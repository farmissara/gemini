import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { EnvReader } from './rateLimiter.ts';
import { DEFAULT_LATE_CUTOFF_TIME, normalizeCutoffTime } from '../lib/attendanceAlertsLogic.ts';

function getSupabaseClients(getEnv: EnvReader, token?: string): {
  admin: SupabaseClient;
  userClient: SupabaseClient | null;
} | null {
  const url = getEnv('SUPABASE_URL') || getEnv('VITE_SUPABASE_URL');
  const serviceKey = getEnv('SUPABASE_SERVICE_ROLE_KEY');
  const anonKey =
    getEnv('SUPABASE_ANON_KEY') ||
    getEnv('SUPABASE_PUBLISHABLE_KEY') ||
    getEnv('VITE_SUPABASE_ANON_KEY') ||
    getEnv('VITE_SUPABASE_PUBLISHABLE_KEY');
  if (!url || !serviceKey) return null;

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const userClient =
    token && anonKey
      ? createClient(url, anonKey, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: { headers: { Authorization: `Bearer ${token}` } },
        })
      : null;
  return { admin, userClient };
}

export function hashKioskDeviceKey(rawKey: string): string {
  return createHash('sha256').update(rawKey.trim()).digest('hex');
}

export function verifySharedBridgeSecret(provided: string, expected: string): boolean {
  const a = Buffer.from(provided.trim(), 'utf8');
  const b = Buffer.from(expected.trim(), 'utf8');
  return a.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

async function requireSchoolAdmin(
  req: Request,
  res: Response,
  getEnv: EnvReader,
  schoolId: string
): Promise<{ admin: SupabaseClient; userId: string } | null> {
  const token = (req.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) {
    res.status(401).json({ error: 'AUTH_REQUIRED' });
    return null;
  }
  const clients = getSupabaseClients(getEnv, token);
  if (!clients?.userClient) {
    res.status(503).json({ error: 'SUPABASE_NOT_CONFIGURED' });
    return null;
  }
  const { data: authData, error: authErr } = await clients.userClient.auth.getUser(token);
  if (authErr || !authData.user) {
    res.status(401).json({ error: 'INVALID_SESSION' });
    return null;
  }
  const { data: profile } = await clients.admin
    .from('user_profiles')
    .select('role, school_id, status')
    .eq('id', authData.user.id)
    .maybeSingle();

  if (
    !profile ||
    profile.status !== 'active' ||
    (profile.role !== 'super_admin' && !(profile.role === 'admin' && profile.school_id === schoolId))
  ) {
    res.status(403).json({ error: 'FORBIDDEN' });
    return null;
  }
  return { admin: clients.admin, userId: authData.user.id };
}

async function resolveKioskDevice(
  req: Request,
  getEnv: EnvReader,
  admin: SupabaseClient,
  requestedSchoolId?: string
): Promise<{ deviceId: string; schoolId: string; gateZone: string; deviceType: string } | null> {
  const providedKey = (req.get('x-kiosk-key') || '').trim();
  if (!providedKey) return null;

  const keyHash = hashKioskDeviceKey(providedKey);
  const { data: device } = await admin
    .from('school_gate_devices')
    .select('id, school_id, gate_zone, device_type, status')
    .eq('key_hash', keyHash)
    .maybeSingle();

  if (device && device.status === 'active') {
    return {
      deviceId: String(device.id),
      schoolId: String(device.school_id),
      gateZone: String(device.gate_zone || 'ประตูหลัก'),
      deviceType: String(device.device_type || 'rfid'),
    };
  }

  const sharedSecret = getEnv('GATE_KIOSK_BRIDGE_SECRET') || '';
  if (sharedSecret && verifySharedBridgeSecret(providedKey, sharedSecret) && requestedSchoolId) {
    return {
      deviceId: 'env_bridge_gateway',
      schoolId: requestedSchoolId,
      gateZone: 'Hardware Bridge',
      deviceType: 'hybrid',
    };
  }
  return null;
}

export function createKioskBridgeRouter(getEnv: EnvReader) {
  const router = Router();

  router.get('/devices', async (req: Request, res: Response) => {
    const schoolId = String(req.query.schoolId || '').trim();
    if (!schoolId) return res.status(400).json({ error: 'SCHOOL_ID_REQUIRED' });

    const auth = await requireSchoolAdmin(req, res, getEnv, schoolId);
    if (!auth) return;

    const [devRes, evtRes] = await Promise.all([
      auth.admin
        .from('school_gate_devices')
        .select('id, school_id, name, gate_zone, device_type, vendor, key_prefix, status, last_heartbeat_at, last_ip, firmware_version, created_at, updated_at')
        .eq('school_id', schoolId)
        .order('created_at', { ascending: false }),
      auth.admin
        .from('kiosk_scan_events')
        .select('*')
        .eq('school_id', schoolId)
        .order('captured_at', { ascending: false })
        .limit(50),
    ]);

    const devices = (devRes.data || []).map((d) => ({
      id: String(d.id),
      schoolId: String(d.school_id),
      name: String(d.name),
      gateZone: String(d.gate_zone || ''),
      deviceType: d.device_type,
      vendor: d.vendor ? String(d.vendor) : undefined,
      keyPrefix: String(d.key_prefix),
      status: d.status,
      lastHeartbeatAt: d.last_heartbeat_at ? String(d.last_heartbeat_at) : null,
      lastIp: d.last_ip ? String(d.last_ip) : null,
      firmwareVersion: d.firmware_version ? String(d.firmware_version) : undefined,
      createdAt: String(d.created_at),
      updatedAt: String(d.updated_at),
    }));

    const events = (evtRes.data || []).map((e) => ({
      id: String(e.id),
      schoolId: String(e.school_id),
      deviceId: String(e.device_id),
      externalEventId: String(e.external_event_id),
      studentId: e.student_id ? String(e.student_id) : null,
      studentIdNumber: e.student_id_number ? String(e.student_id_number) : '',
      studentName: e.student_name ? String(e.student_name) : '',
      scanIdentifier: String(e.scan_identifier),
      deviceType: e.device_type,
      direction: e.direction,
      confidence: typeof e.confidence === 'number' ? e.confidence : null,
      attendanceStatus: String(e.attendance_status || 'present'),
      attendanceRecordId: e.attendance_record_id ? String(e.attendance_record_id) : null,
      capturedAt: String(e.captured_at),
    }));

    return res.json({ ok: true, devices, events });
  });

  router.post('/devices', async (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const schoolId = String(body.schoolId || '').trim();
    const name = String(body.name || '').trim().slice(0, 100);
    if (!schoolId || !name) return res.status(400).json({ error: 'INVALID_PAYLOAD' });

    const auth = await requireSchoolAdmin(req, res, getEnv, schoolId);
    if (!auth) return;

    const rawSecret = `gk_${randomBytes(24).toString('hex')}`;
    const keyHash = hashKioskDeviceKey(rawSecret);
    const keyPrefix = rawSecret.slice(0, 11);
    const now = new Date().toISOString();

    const { data: created, error } = await auth.admin
      .from('school_gate_devices')
      .insert({
        id: `dev_${Date.now()}_${randomBytes(3).toString('hex')}`,
        school_id: schoolId,
        name,
        gate_zone: String(body.gateZone || 'ประตูหลัก').slice(0, 80),
        device_type: String(body.deviceType || 'rfid'),
        vendor: String(body.vendor || 'Generic RFID / Face Terminal').slice(0, 80),
        key_prefix: keyPrefix,
        key_hash: keyHash,
        status: 'active',
        created_by_user_id: auth.userId,
        created_at: now,
        updated_at: now,
      })
      .select('id, school_id, name, gate_zone, device_type, vendor, key_prefix, status, last_heartbeat_at, last_ip, firmware_version, created_at, updated_at')
      .single();

    if (error) return res.status(500).json({ error: 'DEVICE_CREATE_FAILED', message: error.message });

    return res.json({
      ok: true,
      deviceKey: rawSecret, // Revealed ONCE on creation
      device: {
        id: String(created.id),
        schoolId: String(created.school_id),
        name: String(created.name),
        gateZone: String(created.gate_zone),
        deviceType: created.device_type,
        vendor: created.vendor ? String(created.vendor) : undefined,
        keyPrefix: String(created.key_prefix),
        status: created.status,
        lastHeartbeatAt: null,
        lastIp: null,
        createdAt: String(created.created_at),
        updatedAt: String(created.updated_at),
      },
    });
  });

  router.delete('/devices/:deviceId', async (req: Request, res: Response) => {
    const deviceId = String(req.params.deviceId || '').trim();
    const schoolId = String(req.query.schoolId || '').trim();
    if (!deviceId || !schoolId) return res.status(400).json({ error: 'INVALID_PAYLOAD' });

    const auth = await requireSchoolAdmin(req, res, getEnv, schoolId);
    if (!auth) return;

    const { error } = await auth.admin
      .from('school_gate_devices')
      .delete()
      .eq('id', deviceId)
      .eq('school_id', schoolId);

    if (error) return res.status(500).json({ error: 'DEVICE_DELETE_FAILED' });
    return res.json({ ok: true });
  });

  router.post('/heartbeat', async (req: Request, res: Response) => {
    const clients = getSupabaseClients(getEnv);
    if (!clients) return res.status(503).json({ error: 'SUPABASE_NOT_CONFIGURED' });

    const body = (req.body || {}) as Record<string, unknown>;
    const device = await resolveKioskDevice(
      req,
      getEnv,
      clients.admin,
      typeof body.schoolId === 'string' ? body.schoolId.trim() : undefined
    );
    if (!device) return res.status(401).json({ error: 'INVALID_KIOSK_KEY' });

    const clientIp = (req.ip || req.socket.remoteAddress || '').slice(0, 64);
    const now = new Date().toISOString();
    if (device.deviceId !== 'env_bridge_gateway') {
      await clients.admin
        .from('school_gate_devices')
        .update({
          last_heartbeat_at: now,
          last_ip: clientIp,
          firmware_version:
            typeof body.firmwareVersion === 'string' ? body.firmwareVersion.slice(0, 40) : undefined,
          updated_at: now,
        })
        .eq('id', device.deviceId)
        .eq('school_id', device.schoolId);
    }

    return res.json({ ok: true, schoolId: device.schoolId, deviceId: device.deviceId, serverTime: now });
  });

  // Ingest single scan or offline-batched scans from RFID / Face Scan / QR Gate Terminals
  router.post('/scan', async (req: Request, res: Response) => {
    const clients = getSupabaseClients(getEnv);
    if (!clients) return res.status(503).json({ error: 'SUPABASE_NOT_CONFIGURED' });

    const body = (req.body || {}) as Record<string, unknown>;
    const device = await resolveKioskDevice(
      req,
      getEnv,
      clients.admin,
      typeof body.schoolId === 'string' ? body.schoolId.trim() : undefined
    );
    if (!device) return res.status(401).json({ error: 'INVALID_KIOSK_KEY' });

    const rawEvents = Array.isArray(body.events) ? body.events.slice(0, 100) : [body];
    const results: Array<{ externalEventId: string; status: string; studentName?: string }> = [];

    let schoolLateCutoffTime = DEFAULT_LATE_CUTOFF_TIME;
    try {
      const { data: schoolRow } = await clients.admin
        .from('schools')
        .select('feature_flags')
        .eq('id', device.schoolId)
        .maybeSingle();
      const flags =
        schoolRow?.feature_flags && typeof schoolRow.feature_flags === 'object'
          ? (schoolRow.feature_flags as Record<string, unknown>)
          : {};
      schoolLateCutoffTime = normalizeCutoffTime(flags.lateCutoffTime, DEFAULT_LATE_CUTOFF_TIME);
    } catch {
      schoolLateCutoffTime = DEFAULT_LATE_CUTOFF_TIME;
    }

    for (const item of rawEvents) {
      if (!item || typeof item !== 'object') continue;
      const evt = item as Record<string, unknown>;
      const scanIdentifier = String(
        evt.scanIdentifier || evt.rfidUid || evt.studentIdNumber || evt.faceMatchId || ''
      ).trim().slice(0, 120);
      if (!scanIdentifier) continue;

      const externalEventId = String(
        evt.externalEventId || `${device.deviceId}_${scanIdentifier}_${evt.capturedAt || Date.now()}`
      ).slice(0, 140);
      const direction = evt.direction === 'check_out' ? 'check_out' : 'check_in';
      const capturedAt =
        typeof evt.capturedAt === 'string' && !Number.isNaN(Date.parse(evt.capturedAt))
          ? evt.capturedAt
          : new Date().toISOString();
      const confidence =
        typeof evt.confidence === 'number' && Number.isFinite(evt.confidence)
          ? Math.max(0, Math.min(100, evt.confidence))
          : null;

      // Deduplicate offline replay events
      const { data: existingEvt } = await clients.admin
        .from('kiosk_scan_events')
        .select('id, student_name')
        .eq('school_id', device.schoolId)
        .eq('external_event_id', externalEventId)
        .maybeSingle();

      if (existingEvt) {
        results.push({
          externalEventId,
          status: 'duplicate_skipped',
          studentName: existingEvt.student_name ? String(existingEvt.student_name) : undefined,
        });
        continue;
      }

      // Resolve student by student_id_number or id
      const { data: studentRow } = await clients.admin
        .from('students')
        .select('id, student_id_number, prefix_th, first_name_th, last_name_th, grade_level, classroom')
        .eq('school_id', device.schoolId)
        .or(`student_id_number.eq.${scanIdentifier},id.eq.${scanIdentifier}`)
        .limit(1)
        .maybeSingle();

      const studentName = studentRow
        ? `${studentRow.prefix_th || ''}${studentRow.first_name_th} ${studentRow.last_name_th}`.trim()
        : '';

      const bkkDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date(capturedAt));
      const bkkTime = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Bangkok',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }).format(new Date(capturedAt));

      let attendanceRecordId: string | null = null;
      const attendanceStatus = bkkTime > schoolLateCutoffTime && direction === 'check_in' ? 'late' : 'present';

      if (studentRow) {
        attendanceRecordId = `att_kiosk_${Date.now()}_${randomBytes(3).toString('hex')}`;
        await clients.admin.from('attendance').insert({
          id: attendanceRecordId,
          school_id: device.schoolId,
          user_id: String(studentRow.id),
          user_type: 'student',
          user_name: studentName,
          user_code: String(studentRow.student_id_number || ''),
          grade_room: `${studentRow.grade_level || ''}${studentRow.classroom ? `/${studentRow.classroom}` : ''}`,
          date: bkkDate,
          time: bkkTime,
          status: attendanceStatus,
          check_type: direction,
          method: device.deviceType === 'face_scan' ? 'face_scan' : 'rfid_gate',
          recorded_by: `Kiosk: ${device.gateZone}`,
        });
      }

      if (device.deviceId !== 'env_bridge_gateway') {
        await clients.admin.from('kiosk_scan_events').insert({
          id: `kevt_${Date.now()}_${randomBytes(3).toString('hex')}`,
          school_id: device.schoolId,
          device_id: device.deviceId,
          external_event_id: externalEventId,
          student_id: studentRow ? String(studentRow.id) : null,
          student_id_number: studentRow ? String(studentRow.student_id_number || '') : scanIdentifier,
          student_name: studentName || 'ไม่พบข้อมูลรหัส',
          scan_identifier: scanIdentifier,
          device_type: String(evt.deviceType || device.deviceType),
          direction,
          confidence,
          attendance_status: studentRow ? attendanceStatus : 'unmatched',
          attendance_record_id: attendanceRecordId,
          captured_at: capturedAt,
        });
      }

      results.push({
        externalEventId,
        status: studentRow ? 'recorded' : 'unmatched_identifier',
        studentName: studentName || undefined,
      });
    }

    return res.json({ ok: true, processedCount: results.length, results });
  });

  return router;
}
