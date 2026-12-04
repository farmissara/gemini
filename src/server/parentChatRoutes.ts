import { Router, type Request, type Response } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { EnvReader } from './rateLimiter.ts';
import type {
  ParentAppointment,
  ParentTeacherMessage,
  ParentTeacherThread,
  TeacherOfficeHoursPolicy,
  WeekdayCode,
} from '../types.ts';

function getSupabaseClients(getEnv: EnvReader, token: string): {
  admin: SupabaseClient;
  userClient: SupabaseClient;
} | null {
  const url = getEnv('SUPABASE_URL') || getEnv('VITE_SUPABASE_URL');
  const serviceKey = getEnv('SUPABASE_SERVICE_ROLE_KEY');
  const anonKey =
    getEnv('SUPABASE_ANON_KEY') ||
    getEnv('SUPABASE_PUBLISHABLE_KEY') ||
    getEnv('VITE_SUPABASE_ANON_KEY') ||
    getEnv('VITE_SUPABASE_PUBLISHABLE_KEY');
  if (!url || !serviceKey || !anonKey || !token) return null;

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const userClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  return { admin, userClient };
}

function getBangkokWeekdayAndTime(now = new Date()): { weekday: WeekdayCode; hhmm: string } {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Bangkok',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(now);
  const weekdayRaw = (parts.find((p) => p.type === 'weekday')?.value || 'Mon').toLowerCase().slice(0, 3);
  const hourRaw = parts.find((p) => p.type === 'hour')?.value || '08';
  const minRaw = parts.find((p) => p.type === 'minute')?.value || '00';
  const hour = hourRaw === '24' ? '00' : hourRaw.padStart(2, '0');
  return {
    weekday: weekdayRaw as WeekdayCode,
    hhmm: `${hour}:${minRaw.padStart(2, '0')}`,
  };
}

export function evaluateServerOfficeHours(policy: {
  allowedDays: string[];
  startTime: string;
  endTime: string;
  allowQueueOutsideHours: boolean;
  vacationMode: boolean;
}, now = new Date()): { isOpenNow: boolean; shouldQueue: boolean; label: string } {
  if (policy.vacationMode) {
    return {
      isOpenNow: false,
      shouldQueue: policy.allowQueueOutsideHours,
      label: `ครูเปิดโหมดพักการตอบข้อความ (${policy.startTime}–${policy.endTime} น.)`,
    };
  }
  const { weekday, hhmm } = getBangkokWeekdayAndTime(now);
  const isOpenNow =
    policy.allowedDays.includes(weekday) &&
    hhmm >= policy.startTime &&
    hhmm <= policy.endTime;

  return {
    isOpenNow,
    shouldQueue: !isOpenNow && policy.allowQueueOutsideHours,
    label: isOpenNow
      ? 'อยู่ในเวลาทำการ'
      : `จะแจ้งเตือนครูเมื่อถึง ${policy.startTime} น. ของวันทำการถัดไป`,
  };
}

async function resolveAuthenticatedMember(
  req: Request,
  res: Response,
  getEnv: EnvReader,
  schoolId: string
): Promise<{
  admin: SupabaseClient;
  userId: string;
  role: string;
  schoolId: string;
  displayName: string;
  linkedStudentId?: string | null;
} | null> {
  const token = (req.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) {
    res.status(401).json({ error: 'AUTH_REQUIRED' });
    return null;
  }
  const clients = getSupabaseClients(getEnv, token);
  if (!clients) {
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
    .select('role, school_id, status, full_name, display_name, linked_student_id')
    .eq('id', authData.user.id)
    .maybeSingle();

  if (!profile || profile.status !== 'active') {
    res.status(403).json({ error: 'FORBIDDEN' });
    return null;
  }

  const role = String(profile.role);
  if (role !== 'super_admin' && profile.school_id !== schoolId) {
    res.status(403).json({ error: 'SCHOOL_MISMATCH' });
    return null;
  }

  if (!['super_admin', 'admin', 'teacher', 'parent'].includes(role)) {
    res.status(403).json({ error: 'ROLE_FORBIDDEN' });
    return null;
  }

  return {
    admin: clients.admin,
    userId: authData.user.id,
    role,
    schoolId,
    displayName: String(profile.full_name || profile.display_name || 'ผู้ใช้งาน'),
    linkedStudentId: profile.linked_student_id ? String(profile.linked_student_id) : null,
  };
}

async function getLinkedStudentIdsForParent(
  admin: SupabaseClient,
  userId: string,
  directLinkedId?: string | null
): Promise<Set<string>> {
  const set = new Set<string>();
  if (directLinkedId) set.add(directLinkedId);
  const { data } = await admin
    .from('parent_student_links')
    .select('student_id')
    .eq('parent_user_id', userId);
  if (Array.isArray(data)) {
    for (const row of data) {
      if (row.student_id) set.add(String(row.student_id));
    }
  }
  return set;
}

export function createParentChatRouter(getEnv: EnvReader) {
  const router = Router();

  router.get('/workspace', async (req: Request, res: Response) => {
    const schoolId = String(req.query.schoolId || '').trim();
    if (!schoolId) return res.status(400).json({ error: 'SCHOOL_ID_REQUIRED' });

    const member = await resolveAuthenticatedMember(req, res, getEnv, schoolId);
    if (!member) return;

    const linkedStudentIds =
      member.role === 'parent'
        ? await getLinkedStudentIdsForParent(member.admin, member.userId, member.linkedStudentId)
        : null;

    const [ohRes, threadsRes, msgsRes] = await Promise.all([
      member.admin.from('teacher_office_hours').select('*').eq('school_id', schoolId),
      member.admin
        .from('parent_teacher_threads')
        .select('*')
        .eq('school_id', schoolId)
        .order('last_message_at', { ascending: false }),
      member.admin
        .from('parent_teacher_messages')
        .select('*')
        .eq('school_id', schoolId)
        .order('created_at', { ascending: true }),
    ]);

    const officeHours: TeacherOfficeHoursPolicy[] = (ohRes.data || []).map((row) => ({
      id: String(row.id),
      schoolId: String(row.school_id),
      teacherId: String(row.teacher_id),
      teacherName: String(row.teacher_name),
      allowedDays: Array.isArray(row.allowed_days) ? (row.allowed_days as WeekdayCode[]) : ['mon', 'tue', 'wed', 'thu', 'fri'],
      startTime: String(row.start_time || '08:00'),
      endTime: String(row.end_time || '16:30'),
      allowQueueOutsideHours: Boolean(row.allow_queue_outside_hours ?? true),
      autoReplyTh: String(row.auto_reply_th || ''),
      vacationMode: Boolean(row.vacation_mode ?? false),
      updatedAt: String(row.updated_at || new Date().toISOString()),
    }));

    const threads: ParentTeacherThread[] = (threadsRes.data || [])
      .filter((row) => !linkedStudentIds || linkedStudentIds.has(String(row.student_id)))
      .map((row) => ({
        id: String(row.id),
        schoolId: String(row.school_id),
        studentId: String(row.student_id),
        studentName: String(row.student_name),
        gradeRoom: String(row.grade_room || ''),
        teacherId: String(row.teacher_id),
        teacherName: String(row.teacher_name),
        parentName: String(row.parent_name || 'ผู้ปกครอง'),
        subjectTh: String(row.subject_th || ''),
        lastMessagePreview: String(row.last_message_preview || ''),
        lastMessageAt: String(row.last_message_at || new Date().toISOString()),
        unreadForTeacher: Number(row.unread_for_teacher || 0),
        unreadForParent: Number(row.unread_for_parent || 0),
        createdAt: String(row.created_at || new Date().toISOString()),
      }));

    const messagesByThread: Record<string, ParentTeacherMessage[]> = {};
    for (const row of msgsRes.data || []) {
      const studentId = String(row.student_id);
      if (linkedStudentIds && !linkedStudentIds.has(studentId)) continue;
      const tid = String(row.thread_id);
      if (!messagesByThread[tid]) messagesByThread[tid] = [];
      messagesByThread[tid].push({
        id: String(row.id),
        threadId: tid,
        schoolId: String(row.school_id),
        studentId,
        senderRole: row.sender_role as 'teacher' | 'admin' | 'parent',
        senderName: String(row.sender_name || ''),
        body: String(row.body || ''),
        deliveryStatus: (row.delivery_status as 'delivered' | 'queued') || 'delivered',
        queuedUntilLabel: row.queued_until_label ? String(row.queued_until_label) : undefined,
        createdAt: String(row.created_at || new Date().toISOString()),
      });
    }

    return res.json({ ok: true, officeHours, threads, messagesByThread });
  });

  router.put('/office-hours', async (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const schoolId = String(body.schoolId || '').trim();
    const teacherId = String(body.teacherId || '').trim();
    if (!schoolId || !teacherId) return res.status(400).json({ error: 'INVALID_PAYLOAD' });

    const member = await resolveAuthenticatedMember(req, res, getEnv, schoolId);
    if (!member) return;
    if (!['super_admin', 'admin', 'teacher'].includes(member.role)) {
      return res.status(403).json({ error: 'STAFF_ONLY' });
    }

    const { error } = await member.admin.from('teacher_office_hours').upsert(
      {
        id: String(body.id || `oh_${schoolId}_${teacherId}`),
        school_id: schoolId,
        teacher_id: teacherId,
        teacher_user_id: member.userId,
        teacher_name: String(body.teacherName || member.displayName),
        allowed_days: Array.isArray(body.allowedDays) ? body.allowedDays : ['mon', 'tue', 'wed', 'thu', 'fri'],
        start_time: String(body.startTime || '08:00'),
        end_time: String(body.endTime || '16:30'),
        allow_queue_outside_hours: Boolean(body.allowQueueOutsideHours ?? true),
        auto_reply_th: String(body.autoReplyTh || ''),
        vacation_mode: Boolean(body.vacationMode ?? false),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'school_id,teacher_id' }
    );
    if (error) return res.status(500).json({ error: 'SAVE_OFFICE_HOURS_FAILED', message: error.message });
    return res.json({ ok: true });
  });

  router.post('/messages', async (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const schoolId = String(body.schoolId || '').trim();
    const studentId = String(body.studentId || '').trim();
    const teacherId = String(body.teacherId || '').trim();
    const textBody = String(body.body || '').trim().slice(0, 2000);
    if (!schoolId || !studentId || !teacherId || !textBody) {
      return res.status(400).json({ error: 'INVALID_PAYLOAD' });
    }

    const member = await resolveAuthenticatedMember(req, res, getEnv, schoolId);
    if (!member) return;

    if (member.role === 'parent') {
      const linked = await getLinkedStudentIdsForParent(member.admin, member.userId, member.linkedStudentId);
      if (!linked.has(studentId)) {
        return res.status(403).json({ error: 'STUDENT_LINK_REQUIRED' });
      }
    }

    let deliveryStatus: 'delivered' | 'queued' = 'delivered';
    let queuedUntilLabel: string | undefined;

    if (member.role === 'parent') {
      const { data: policyRow } = await member.admin
        .from('teacher_office_hours')
        .select('*')
        .eq('school_id', schoolId)
        .eq('teacher_id', teacherId)
        .maybeSingle();

      const policyEval = evaluateServerOfficeHours({
        allowedDays: Array.isArray(policyRow?.allowed_days)
          ? (policyRow.allowed_days as string[])
          : ['mon', 'tue', 'wed', 'thu', 'fri'],
        startTime: String(policyRow?.start_time || '08:00'),
        endTime: String(policyRow?.end_time || '16:30'),
        allowQueueOutsideHours: Boolean(policyRow?.allow_queue_outside_hours ?? true),
        vacationMode: Boolean(policyRow?.vacation_mode ?? false),
      });

      if (!policyEval.isOpenNow) {
        if (!policyEval.shouldQueue) {
          return res.status(403).json({
            error: 'OUTSIDE_OFFICE_HOURS',
            reason: `อยู่นอกเวลาทำการของครู และครูปิดการฝากข้อความชั่วคราว`,
          });
        }
        deliveryStatus = 'queued';
        queuedUntilLabel = policyEval.label;
      }
    }

    const now = new Date().toISOString();
    const threadId = `thr_${schoolId}_${studentId}_${teacherId}`;
    const senderRole: 'teacher' | 'admin' | 'parent' =
      member.role === 'parent' ? 'parent' : member.role === 'teacher' ? 'teacher' : 'admin';

    const { data: existingThread } = await member.admin
      .from('parent_teacher_threads')
      .select('*')
      .eq('id', threadId)
      .maybeSingle();

    const { data: threadRow, error: threadErr } = await member.admin
      .from('parent_teacher_threads')
      .upsert(
        {
          id: threadId,
          school_id: schoolId,
          student_id: studentId,
          student_name: String(body.studentName || existingThread?.student_name || 'นักเรียน'),
          grade_room: String(body.gradeRoom || existingThread?.grade_room || ''),
          teacher_id: teacherId,
          teacher_name: String(body.teacherName || existingThread?.teacher_name || 'ครูประจำชั้น'),
          parent_user_id: member.role === 'parent' ? member.userId : existingThread?.parent_user_id || null,
          parent_name: member.role === 'parent' ? member.displayName : existingThread?.parent_name || 'ผู้ปกครอง',
          subject_th: String(body.subjectTh || existingThread?.subject_th || 'ติดต่อสื่อสารครู-ผู้ปกครอง'),
          last_message_preview: textBody.slice(0, 80),
          last_message_at: now,
          unread_for_teacher:
            senderRole === 'parent' ? Number(existingThread?.unread_for_teacher || 0) + 1 : 0,
          unread_for_parent:
            senderRole !== 'parent' ? Number(existingThread?.unread_for_parent || 0) + 1 : 0,
        },
        { onConflict: 'school_id,student_id,teacher_id' }
      )
      .select('*')
      .single();

    if (threadErr) return res.status(500).json({ error: 'THREAD_UPSERT_FAILED', message: threadErr.message });

    const { data: msgRow, error: msgErr } = await member.admin
      .from('parent_teacher_messages')
      .insert({
        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        thread_id: threadRow.id,
        school_id: schoolId,
        student_id: studentId,
        sender_user_id: member.userId,
        sender_role: senderRole,
        sender_name: member.displayName,
        body: textBody,
        delivery_status: deliveryStatus,
        queued_until_label: queuedUntilLabel || null,
        created_at: now,
      })
      .select('*')
      .single();

    if (msgErr) return res.status(500).json({ error: 'MESSAGE_INSERT_FAILED', message: msgErr.message });

    return res.json({
      ok: true,
      thread: {
        id: String(threadRow.id),
        schoolId: String(threadRow.school_id),
        studentId: String(threadRow.student_id),
        studentName: String(threadRow.student_name),
        gradeRoom: String(threadRow.grade_room || ''),
        teacherId: String(threadRow.teacher_id),
        teacherName: String(threadRow.teacher_name),
        parentName: String(threadRow.parent_name || ''),
        subjectTh: String(threadRow.subject_th || ''),
        lastMessagePreview: String(threadRow.last_message_preview || ''),
        lastMessageAt: String(threadRow.last_message_at),
        unreadForTeacher: Number(threadRow.unread_for_teacher || 0),
        unreadForParent: Number(threadRow.unread_for_parent || 0),
        createdAt: String(threadRow.created_at),
      },
      message: {
        id: String(msgRow.id),
        threadId: String(msgRow.thread_id),
        schoolId: String(msgRow.school_id),
        studentId: String(msgRow.student_id),
        senderRole: msgRow.sender_role,
        senderName: String(msgRow.sender_name),
        body: String(msgRow.body),
        deliveryStatus: msgRow.delivery_status,
        queuedUntilLabel: msgRow.queued_until_label ? String(msgRow.queued_until_label) : undefined,
        createdAt: String(msgRow.created_at),
      },
    });
  });

  router.get('/appointments', async (req: Request, res: Response) => {
    const schoolId = String(req.query.schoolId || '').trim();
    if (!schoolId) return res.status(400).json({ error: 'SCHOOL_ID_REQUIRED' });

    const member = await resolveAuthenticatedMember(req, res, getEnv, schoolId);
    if (!member) return;

    const linkedStudentIds =
      member.role === 'parent'
        ? await getLinkedStudentIdsForParent(member.admin, member.userId, member.linkedStudentId)
        : null;

    const { data, error } = await member.admin
      .from('parent_appointments')
      .select('*')
      .eq('school_id', schoolId)
      .order('appointment_date', { ascending: false });

    if (error) return res.status(500).json({ error: 'LOOKUP_FAILED' });

    const appointments: ParentAppointment[] = (data || [])
      .filter((row) => !linkedStudentIds || linkedStudentIds.has(String(row.student_id)))
      .map((row) => ({
        id: String(row.id),
        schoolId: String(row.school_id),
        studentId: String(row.student_id),
        studentName: String(row.student_name),
        gradeRoom: String(row.grade_room || ''),
        teacherId: String(row.teacher_id),
        teacherName: String(row.teacher_name),
        parentName: String(row.parent_name || ''),
        appointmentDate: String(row.appointment_date),
        startTime: String(row.start_time),
        endTime: String(row.end_time),
        meetingMode: row.meeting_mode as ParentAppointment['meetingMode'],
        topic: String(row.topic),
        notes: row.notes ? String(row.notes) : undefined,
        locationOrLink: row.location_or_link ? String(row.location_or_link) : undefined,
        status: row.status as ParentAppointment['status'],
        createdAt: String(row.created_at),
        updatedAt: String(row.updated_at),
      }));

    return res.json({ ok: true, appointments });
  });

  router.post('/appointments', async (req: Request, res: Response) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const schoolId = String(body.schoolId || '').trim();
    const studentId = String(body.studentId || '').trim();
    const teacherId = String(body.teacherId || '').trim();
    const appointmentDate = String(body.appointmentDate || '').trim();
    const startTime = String(body.startTime || '').trim();
    const endTime = String(body.endTime || '').trim();
    const topic = String(body.topic || '').trim().slice(0, 200);

    if (!schoolId || !studentId || !teacherId || !appointmentDate || !startTime || !endTime || !topic) {
      return res.status(400).json({ error: 'INVALID_PAYLOAD' });
    }
    if (startTime >= endTime) {
      return res.status(400).json({ error: 'INVALID_TIME_RANGE', message: 'เวลาสิ้นสุดต้องมากกว่าเวลาเริ่มต้น' });
    }

    const member = await resolveAuthenticatedMember(req, res, getEnv, schoolId);
    if (!member) return;

    if (member.role === 'parent') {
      const linked = await getLinkedStudentIdsForParent(member.admin, member.userId, member.linkedStudentId);
      if (!linked.has(studentId)) {
        return res.status(403).json({ error: 'STUDENT_LINK_REQUIRED' });
      }
    }

    const { data: sameDayRows } = await member.admin
      .from('parent_appointments')
      .select('id, start_time, end_time, status')
      .eq('school_id', schoolId)
      .eq('teacher_id', teacherId)
      .eq('appointment_date', appointmentDate)
      .neq('status', 'cancelled');

    const conflict = (sameDayRows || []).find(
      (r) => startTime < String(r.end_time) && endTime > String(r.start_time)
    );
    if (conflict) {
      return res.status(409).json({
        error: 'APPOINTMENT_CONFLICT',
        message: `ครูมีนัดหมายในช่วง ${conflict.start_time}–${conflict.end_time} น. แล้ว`,
      });
    }

    const now = new Date().toISOString();
    const { data: row, error } = await member.admin
      .from('parent_appointments')
      .insert({
        id: `apt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        school_id: schoolId,
        student_id: studentId,
        student_name: String(body.studentName || 'นักเรียน'),
        grade_room: String(body.gradeRoom || ''),
        teacher_id: teacherId,
        teacher_name: String(body.teacherName || 'ครูประจำชั้น'),
        parent_user_id: member.role === 'parent' ? member.userId : null,
        parent_name: String(body.parentName || member.displayName),
        appointment_date: appointmentDate,
        start_time: startTime,
        end_time: endTime,
        meeting_mode: String(body.meetingMode || 'in_person'),
        topic,
        notes: typeof body.notes === 'string' ? body.notes.slice(0, 500) : '',
        location_or_link: typeof body.locationOrLink === 'string' ? body.locationOrLink.slice(0, 300) : '',
        status: member.role === 'parent' ? 'requested' : 'confirmed',
        created_at: now,
        updated_at: now,
      })
      .select('*')
      .single();

    if (error) return res.status(500).json({ error: 'APPOINTMENT_CREATE_FAILED', message: error.message });

    return res.json({
      ok: true,
      appointment: {
        id: String(row.id),
        schoolId: String(row.school_id),
        studentId: String(row.student_id),
        studentName: String(row.student_name),
        gradeRoom: String(row.grade_room || ''),
        teacherId: String(row.teacher_id),
        teacherName: String(row.teacher_name),
        parentName: String(row.parent_name),
        appointmentDate: String(row.appointment_date),
        startTime: String(row.start_time),
        endTime: String(row.end_time),
        meetingMode: row.meeting_mode,
        topic: String(row.topic),
        notes: row.notes ? String(row.notes) : undefined,
        locationOrLink: row.location_or_link ? String(row.location_or_link) : undefined,
        status: row.status,
        createdAt: String(row.created_at),
        updatedAt: String(row.updated_at),
      },
    });
  });

  router.patch('/appointments/:appointmentId', async (req: Request, res: Response) => {
    const appointmentId = String(req.params.appointmentId || '').trim();
    const body = (req.body || {}) as Record<string, unknown>;
    const schoolId = String(body.schoolId || '').trim();
    const nextStatus = String(body.status || '').trim();
    if (!appointmentId || !schoolId || !['requested', 'confirmed', 'completed', 'cancelled'].includes(nextStatus)) {
      return res.status(400).json({ error: 'INVALID_PAYLOAD' });
    }

    const member = await resolveAuthenticatedMember(req, res, getEnv, schoolId);
    if (!member) return;

    const { data: existing } = await member.admin
      .from('parent_appointments')
      .select('*')
      .eq('id', appointmentId)
      .eq('school_id', schoolId)
      .maybeSingle();
    if (!existing) return res.status(404).json({ error: 'APPOINTMENT_NOT_FOUND' });

    if (member.role === 'parent') {
      const linked = await getLinkedStudentIdsForParent(member.admin, member.userId, member.linkedStudentId);
      if (!linked.has(String(existing.student_id))) {
        return res.status(403).json({ error: 'STUDENT_LINK_REQUIRED' });
      }
      if (nextStatus !== 'cancelled') {
        return res.status(403).json({ error: 'PARENT_ONLY_CANCEL' });
      }
    }

    const { data: row, error } = await member.admin
      .from('parent_appointments')
      .update({
        status: nextStatus,
        location_or_link:
          typeof body.locationOrLink === 'string'
            ? body.locationOrLink.slice(0, 300)
            : existing.location_or_link,
        updated_at: new Date().toISOString(),
      })
      .eq('id', appointmentId)
      .eq('school_id', schoolId)
      .select('*')
      .single();

    if (error) return res.status(500).json({ error: 'UPDATE_FAILED' });

    return res.json({
      ok: true,
      appointment: {
        id: String(row.id),
        schoolId: String(row.school_id),
        studentId: String(row.student_id),
        studentName: String(row.student_name),
        gradeRoom: String(row.grade_room || ''),
        teacherId: String(row.teacher_id),
        teacherName: String(row.teacher_name),
        parentName: String(row.parent_name),
        appointmentDate: String(row.appointment_date),
        startTime: String(row.start_time),
        endTime: String(row.end_time),
        meetingMode: row.meeting_mode,
        topic: String(row.topic),
        notes: row.notes ? String(row.notes) : undefined,
        locationOrLink: row.location_or_link ? String(row.location_or_link) : undefined,
        status: row.status,
        createdAt: String(row.created_at),
        updatedAt: String(row.updated_at),
      },
    });
  });

  return router;
}
