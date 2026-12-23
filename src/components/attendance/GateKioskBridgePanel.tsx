import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Copy,
  Cpu,
  KeyRound,
  Plus,
  ScanFace,
  ShieldCheck,
  Terminal,
  Trash2,
  Wifi,
} from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { useToast } from '../common/ToastProvider';
import { useOrgTerminology } from '../../hooks/useOrgTerminology';
import { getSupabaseClient } from '../../services/supabase/client';
import { DEFAULT_LATE_CUTOFF_TIME, normalizeCutoffTime } from '../../lib/attendanceAlertsLogic';
import { parseTimeToMinutes } from '../../lib/attendanceCorrections';
import { getSchoolFeatureFlags } from '../../lib/schoolFeatureFlags';
import type {
  AttendanceCheckType,
  AttendanceRecord,
  AttendanceStatus,
  GateDeviceType,
  KioskScanEvent,
  SchoolGateDevice,
  Student,
} from '../../types';

interface GateKioskBridgePanelProps {
  schoolId: string;
  students: Student[];
  lateCutoffTime?: string;
  onRecordAttendance: (
    studentId: string,
    status: AttendanceStatus,
    remarks: string,
    method?: AttendanceRecord['checkinMethod'],
    extra?: {
      recordType?: AttendanceCheckType;
      userName?: string;
      userDepartmentOrRoom?: string;
      date?: string;
      time?: string;
      recordedBy?: string;
    }
  ) => void | Promise<boolean>;
}

const LOCAL_DEVICES_KEY = 'eduverse_gate_devices_v1_';
const LOCAL_EVENTS_KEY = 'eduverse_kiosk_events_v1_';

async function getAccessToken(): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data } = await client.auth.getSession();
  return data.session?.access_token || null;
}

export const GateKioskBridgePanel: React.FC<GateKioskBridgePanelProps> = ({
  schoolId,
  students,
  lateCutoffTime,
  onRecordAttendance,
}) => {
  const toast = useToast();
  const { isSchool, terms } = useOrgTerminology('th');
  const [devices, setDevices] = useState<SchoolGateDevice[]>([]);
  const [events, setEvents] = useState<KioskScanEvent[]>([]);
  const [loading, setLoading] = useState(true);

  // New Device Form
  const [newName, setNewName] = useState('');
  const [newZone, setNewZone] = useState(() => `ประตู 1 (หน้า${terms.orgUnit})`);
  const [newType, setNewType] = useState<GateDeviceType>('rfid');
  const [newVendor, setNewVendor] = useState('Raspberry Pi / ZKTeco / USB-HID');
  const [creating, setCreating] = useState(false);
  const [revealedKey, setRevealedKey] = useState<string | null>(null);

  // HID / RFID Rapid Hardware Reader & Face Scan Bridge Simulator
  const [hidInput, setHidInput] = useState('');
  const [hidDirection, setHidDirection] = useState<AttendanceCheckType>('check_in');
  const [hidMethod, setHidMethod] = useState<'rfid' | 'face_scan'>('rfid');
  const hidInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const load = async () => {
      const token = await getAccessToken();
      if (token) {
        const resp = await fetch(`/api/kiosk/devices?schoolId=${encodeURIComponent(schoolId)}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (resp.ok) {
          const data = (await resp.json().catch(() => null)) as {
            devices?: SchoolGateDevice[];
            events?: KioskScanEvent[];
          } | null;
          if (active && data) {
            setDevices(data.devices || []);
            setEvents(data.events || []);
            setLoading(false);
            return;
          }
        }
      }
      if (active) {
        try {
          const localDev = window.localStorage.getItem(`${LOCAL_DEVICES_KEY}${schoolId}`);
          const localEvt = window.localStorage.getItem(`${LOCAL_EVENTS_KEY}${schoolId}`);
          setDevices(localDev ? (JSON.parse(localDev) as SchoolGateDevice[]) : []);
          setEvents(localEvt ? (JSON.parse(localEvt) as KioskScanEvent[]) : []);
        } catch {
          setDevices([]);
          setEvents([]);
        }
        setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [schoolId]);

  const handleCreateDevice = async () => {
    if (!newName.trim()) {
      toast.error('กรุณาระบุชื่อเครื่องสแกน / ประตู');
      return;
    }
    setCreating(true);
    try {
      const token = await getAccessToken();
      if (token) {
        const resp = await fetch('/api/kiosk/devices', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            schoolId,
            name: newName.trim(),
            gateZone: newZone.trim(),
            deviceType: newType,
            vendor: newVendor.trim(),
          }),
        });
        const data = (await resp.json().catch(() => null)) as {
          ok?: boolean;
          deviceKey?: string;
          device?: SchoolGateDevice;
          message?: string;
        } | null;
        if (!resp.ok || !data?.ok || !data.device) {
          throw new Error(data?.message || 'ลงทะเบียนเครื่องสแกนไม่สำเร็จ');
        }
        setDevices((prev) => [data.device!, ...prev]);
        setRevealedKey(data.deviceKey || null);
      } else {
        const now = new Date().toISOString();
        const mockSecret = `gk_local_${Math.random().toString(36).slice(2, 12)}`;
        const created: SchoolGateDevice = {
          id: `dev_${Date.now()}`,
          schoolId,
          name: newName.trim(),
          gateZone: newZone.trim(),
          deviceType: newType,
          vendor: newVendor.trim(),
          keyPrefix: mockSecret.slice(0, 11),
          status: 'active',
          createdAt: now,
          updatedAt: now,
        };
        const next = [created, ...devices];
        setDevices(next);
        window.localStorage.setItem(`${LOCAL_DEVICES_KEY}${schoolId}`, JSON.stringify(next));
        setRevealedKey(mockSecret);
      }
      setNewName('');
      toast.success('ลงทะเบียนเครื่องอ่านบัตร/สแกนใบหน้าเรียบร้อยแล้ว');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'เกิดข้อผิดพลาด');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteDevice = async (deviceId: string) => {
    const token = await getAccessToken();
    if (token) {
      await fetch(`/api/kiosk/devices/${encodeURIComponent(deviceId)}?schoolId=${encodeURIComponent(schoolId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
    }
    const next = devices.filter((d) => d.id !== deviceId);
    setDevices(next);
    window.localStorage.setItem(`${LOCAL_DEVICES_KEY}${schoolId}`, JSON.stringify(next));
    toast.info('ยกเลิกการเชื่อมต่อเครื่องสแกนแล้ว');
  };

  const handleHidSubmit = async () => {
    const code = hidInput.trim();
    if (!code) return;
    setHidInput('');

    const matched = students.find(
      (s) =>
        s.studentIdNumber.toLowerCase() === code.toLowerCase() ||
        s.id.toLowerCase() === code.toLowerCase() ||
        `${s.firstNameTh} ${s.lastNameTh}`.toLowerCase() === code.toLowerCase()
    );

    const now = new Date();
    const dateStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(now);
    const timeStr = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Bangkok',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).format(now);
    const effectiveLateCutoff = normalizeCutoffTime(
      lateCutoffTime ?? getSchoolFeatureFlags(schoolId).lateCutoffTime,
      DEFAULT_LATE_CUTOFF_TIME,
    );
    const scanMinutes = parseTimeToMinutes(timeStr) ?? (now.getHours() * 60 + now.getMinutes());
    const cutoffMinutes = parseTimeToMinutes(effectiveLateCutoff) ?? (8 * 60 + 30);
    const attStatus: AttendanceStatus = scanMinutes > cutoffMinutes && hidDirection === 'check_in' ? 'late' : 'present';

    if (matched) {
      const fullName = `${matched.firstNameTh} ${matched.lastNameTh}`.trim();
      await onRecordAttendance(
        matched.id,
        attStatus,
        hidMethod === 'face_scan' ? 'สแกนใบหน้า Gate Kiosk' : 'สแกนบัตร RFID Gate Reader',
        hidMethod === 'face_scan' ? 'selfie_geofence' : 'rfid',
        {
          recordType: hidDirection,
          userName: fullName,
          userDepartmentOrRoom: `${matched.gradeLevel}${matched.room ? `/${matched.room}` : ''}`,
          date: dateStr,
          time: timeStr,
          recordedBy: hidMethod === 'face_scan' ? 'Hardware Face Scan Bridge' : 'USB-HID RFID Gate Reader',
        }
      );
      toast.success(
        `บันทึก${
          hidDirection === 'check_in'
            ? isSchool
              ? 'เข้าเรียน'
              : `เข้า${terms.orgUnit}`
            : isSchool
              ? 'กลับบ้าน'
              : `ออก${terms.orgUnit}`
        }: ${fullName} (${timeStr} น.)`
      );
    } else {
      toast.error(`ไม่พบ${terms.memberIdLabel}/บัตร "${code}" ในระบบ`);
    }

    const evt: KioskScanEvent = {
      id: `kevt_${Date.now()}`,
      schoolId,
      deviceId: devices[0]?.id || 'usb_hid_terminal',
      externalEventId: `hid_${Date.now()}`,
      studentId: matched?.id || null,
      studentIdNumber: matched?.studentIdNumber || code,
      studentName: matched ? `${matched.firstNameTh} ${matched.lastNameTh}` : 'ไม่พบข้อมูล',
      scanIdentifier: code,
      deviceType: hidMethod,
      direction: hidDirection,
      confidence: hidMethod === 'face_scan' ? 98.5 : null,
      attendanceStatus: matched ? attStatus : 'unmatched',
      capturedAt: now.toISOString(),
    };
    const nextEvents = [evt, ...events].slice(0, 50);
    setEvents(nextEvents);
    try {
      window.localStorage.setItem(`${LOCAL_EVENTS_KEY}${schoolId}`, JSON.stringify(nextEvents));
    } catch {
      // ignore
    }
    hidInputRef.current?.focus();
  };

  const sampleCurlSnippet = useMemo(() => {
    const endpoint = typeof window !== 'undefined' ? `${window.location.origin}/api/kiosk/scan` : '/api/kiosk/scan';
    return `curl -X POST "${endpoint}" \\
  -H "Content-Type: application/json" \\
  -H "x-kiosk-key: YOUR_DEVICE_KEY" \\
  -d '{"externalEventId":"gate1-17332001","scanIdentifier":"67001","deviceType":"face_scan","direction":"check_in","confidence":98.4}'`;
  }, []);

  return (
    <div className="space-y-4">
      {/* Live USB-HID / RFID & Face Terminal Input */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              {hidMethod === 'face_scan' ? <ScanFace className="w-5 h-5" /> : <Cpu className="w-5 h-5" />}
            </div>
            <div>
              <div className="text-sm font-bold text-[var(--color-text-title)]">
                จุดรับสัญญาณเครื่องอ่านบัตร RFID (USB-HID) / Face Scan Kiosk
              </div>
              <div className="text-[11px] text-[var(--color-text-muted)]">
                เสียบเครื่องอ่านบัตร USB RFID หรือสแกน{terms.memberIdLabel}แล้วกด Enter ระบบจะบันทึกเข้า/ออกทันที
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <select
              value={hidMethod}
              onChange={(e) => setHidMethod(e.target.value as 'rfid' | 'face_scan')}
              className="px-2.5 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
            >
              <option value="rfid">RFID / บัตร{terms.member}</option>
              <option value="face_scan">Face Scan Bridge</option>
            </select>
            <select
              value={hidDirection}
              onChange={(e) => setHidDirection(e.target.value as AttendanceCheckType)}
              className="px-2.5 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
            >
              <option value="check_in">{isSchool ? 'สแกนเข้าโรงเรียน' : `สแกนเข้า${terms.orgUnit}`}</option>
              <option value="check_out">{isSchool ? 'สแกนออกกลับบ้าน' : `สแกนออก${terms.orgUnit}`}</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={hidInputRef}
            type="text"
            value={hidInput}
            onChange={(e) => setHidInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleHidSubmit();
              }
            }}
            placeholder="คลิกช่องนี้เพื่อรอรับรหัสจากเครื่องอ่านบัตร RFID / ยิงบาร์โค้ด..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-[var(--color-primary)]/40 bg-[var(--color-surface)] text-sm font-mono text-[var(--color-text-title)]"
          />
          <button
            type="button"
            onClick={() => void handleHidSubmit()}
            className="px-4 py-2.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold cursor-pointer"
          >
            บันทึกสแกน
          </button>
        </div>
      </div>

      {/* Register Gate / Kiosk Hardware Bridge Device */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 p-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] space-y-3 text-xs">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--color-text-title)]">
            <KeyRound className="w-4 h-4 text-[var(--color-primary)]" />
            <span>ลงทะเบียนเครื่องเทอร์มินัล / สะพานเชื่อมต่อฮาร์ดแวร์</span>
          </div>

          <div className="space-y-2">
            <div>
              <label className="block font-semibold mb-1">ชื่อเครื่องสแกน *</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="เช่น เครื่องสแกนหน้าประตู 1 (ZKTeco)"
                className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold mb-1">จุดติดตั้ง</label>
                <input
                  type="text"
                  value={newZone}
                  onChange={(e) => setNewZone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">ประเภทอุปกรณ์</label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as GateDeviceType)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
                >
                  <option value="rfid">RFID / Smart Card</option>
                  <option value="face_scan">Face Recognition</option>
                  <option value="qr_kiosk">QR Kiosk</option>
                  <option value="hybrid">Hybrid Gate Bridge</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1">ยี่ห้อ / แพลตฟอร์มเชื่อมต่อ</label>
              <input
                type="text"
                value={newVendor}
                onChange={(e) => setNewVendor(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
              />
            </div>
            <button
              type="button"
              disabled={creating}
              onClick={() => void handleCreateDevice()}
              className="w-full py-2.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{creating ? 'กำลังสร้างคีย์อุปกรณ์...' : 'สร้าง Device API Key'}</span>
            </button>
          </div>

          {revealedKey && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-1.5">
              <div className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                <ShieldCheck className="w-4 h-4" />
                <span>Device API Key (แสดงครั้งเดียว โปรดคัดลอกเก็บไว้)</span>
              </div>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-[11px] font-mono break-all bg-black/5 dark:bg-white/5 p-1.5 rounded">
                  {revealedKey}
                </code>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(revealedKey);
                    toast.success('คัดลอก Device API Key แล้ว');
                  }}
                  className="p-1.5 rounded-lg bg-[var(--color-card)] border border-[var(--color-border)] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          <div className="p-3 rounded-xl bg-[var(--color-muted-bg)] space-y-1.5">
            <div className="font-bold flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5" />
              <span>ตัวอย่าง Webhook / Raspberry Pi Bridge API</span>
            </div>
            <pre className="text-[10px] font-mono overflow-x-auto whitespace-pre-wrap text-[var(--color-text-muted)]">
              {sampleCurlSnippet}
            </pre>
          </div>
        </div>

        {/* Registered Devices & Recent Hardware Scan Feed */}
        <div className="lg:col-span-7 space-y-4">
          <div className="p-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-bold text-[var(--color-text-title)] flex items-center gap-2">
                <Wifi className="w-4 h-4 text-[var(--color-primary)]" />
                <span>อุปกรณ์ประตูที่ลงทะเบียน ({devices.length})</span>
              </div>
            </div>

            {loading ? (
              <div className="text-xs text-[var(--color-text-muted)] py-4">กำลังโหลดรายการอุปกรณ์...</div>
            ) : devices.length === 0 ? (
              <div className="text-xs text-[var(--color-text-muted)] py-4">
                ยังไม่มีอุปกรณ์เทอร์มินัลที่เชื่อมต่อ สามารถเพิ่มอุปกรณ์ด้านซ้ายเพื่อรับ API Key
              </div>
            ) : (
              <div className="space-y-2">
                {devices.map((dev) => (
                  <div
                    key={dev.id}
                    className="p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-between gap-2 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2 font-bold text-[var(--color-text-title)]">
                        <span>{dev.name}</span>
                        <StatusBadge
                          status={dev.status === 'active' ? 'success' : 'warning'}
                          label={dev.deviceType.toUpperCase()}
                        />
                      </div>
                      <div className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                        จุดติดตั้ง: {dev.gateZone} • Key Prefix: <span className="font-mono">{dev.keyPrefix}...</span>
                        {dev.lastHeartbeatAt ? ` • Heartbeat: ${dev.lastHeartbeatAt.slice(0, 16)}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteDevice(dev.id)}
                      className="p-2 rounded-lg text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                      title="ลบอุปกรณ์"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] space-y-2.5">
            <div className="text-sm font-bold text-[var(--color-text-title)] flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-600" />
              <span>บันทึกการสแกนผ่านประตู Gate Bridge ล่าสุด ({events.length})</span>
            </div>
            {events.length === 0 ? (
              <div className="text-xs text-[var(--color-text-muted)] py-3">
                ยังไม่มีประวัติการสแกนจากฮาร์ดแวร์
              </div>
            ) : (
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {events.slice(0, 25).map((ev) => (
                  <div
                    key={ev.id}
                    className="p-2.5 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-bold text-[var(--color-text-title)]">
                        {ev.studentName || ev.scanIdentifier}
                      </span>{' '}
                      <span className="text-[11px] text-[var(--color-text-muted)]">
                        ({ev.direction === 'check_in' ? 'เข้า' : 'ออก'} • {ev.deviceType})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {typeof ev.confidence === 'number' && (
                        <span className="text-[10px] font-mono text-indigo-600">{ev.confidence.toFixed(1)}%</span>
                      )}
                      <StatusBadge
                        status={
                          ev.attendanceStatus === 'present'
                            ? 'success'
                            : ev.attendanceStatus === 'late'
                              ? 'warning'
                              : 'danger'
                        }
                        label={ev.attendanceStatus}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
