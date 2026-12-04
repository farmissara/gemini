import { getSupabaseClient } from '../services/supabase/client';
import type {
  ParentAppointment,
  ParentAppointmentStatus,
  ParentTeacherMessage,
  ParentTeacherThread,
  TeacherOfficeHoursPolicy,
  WeekdayCode,
} from '../types';

const OFFICE_HOURS_KEY = 'eduverse_teacher_office_hours_v1_';
const THREADS_KEY = 'eduverse_parent_threads_v1_';
const MESSAGES_KEY = 'eduverse_parent_messages_v1_';
const APPOINTMENTS_KEY = 'eduverse_parent_appointments_v1_';

export const WEEKDAY_LABELS_TH: Record<WeekdayCode, string> = {
  mon: 'จันทร์',
  tue: 'อังคาร',
  wed: 'พุธ',
  thu: 'พฤหัสบดี',
  fri: 'ศุกร์',
  sat: 'เสาร์',
  sun: 'อาทิตย์',
};

const JS_DAY_TO_WEEKDAY: Record<number, WeekdayCode> = {
  0: 'sun',
  1: 'mon',
  2: 'tue',
  3: 'wed',
  4: 'thu',
  5: 'fri',
  6: 'sat',
};

export function createDefaultOfficeHours(
  schoolId: string,
  teacherId: string,
  teacherName: string
): TeacherOfficeHoursPolicy {
  return {
    id: `oh_${schoolId}_${teacherId}`,
    schoolId,
    teacherId,
    teacherName,
    allowedDays: ['mon', 'tue', 'wed', 'thu', 'fri'],
    startTime: '08:00',
    endTime: '16:30',
    allowQueueOutsideHours: true,
    autoReplyTh: 'ขณะนี้อยู่นอกเวลาทำการของครู ระบบจะจัดเก็บข้อความในคิวเพื่อแจ้งครูในเวลาทำการถัดไป',
    vacationMode: false,
    updatedAt: new Date().toISOString(),
  };
}

function getBangkokDateTimeParts(date: Date): { weekday: WeekdayCode; hhmm: string } {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Bangkok',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const weekdayRaw = (parts.find((p) => p.type === 'weekday')?.value || 'Mon').toLowerCase().slice(0, 3);
  const hourRaw = parts.find((p) => p.type === 'hour')?.value || '08';
  const minuteRaw = parts.find((p) => p.type === 'minute')?.value || '00';
  const hour = hourRaw === '24' ? '00' : hourRaw.padStart(2, '0');
  const validWeekdays: WeekdayCode[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  const weekday = validWeekdays.includes(weekdayRaw as WeekdayCode)
    ? (weekdayRaw as WeekdayCode)
    : JS_DAY_TO_WEEKDAY[date.getDay()];

  return { weekday, hhmm: `${hour}:${minuteRaw.padStart(2, '0')}` };
}

export interface OfficeHoursEvaluation {
  isOpenNow: boolean;
  shouldQueue: boolean;
  reasonTh: string;
  windowLabelTh: string;
  nextWindowLabelTh: string;
}

export function evaluateTeacherOfficeHours(
  policy: TeacherOfficeHoursPolicy,
  now = new Date()
): OfficeHoursEvaluation {
  const { weekday, hhmm } = getBangkokDateTimeParts(now);
  const dayNames = policy.allowedDays.map((d) => WEEKDAY_LABELS_TH[d]).join(', ');
  const windowLabelTh = `${dayNames || 'จันทร์-ศุกร์'} ${policy.startTime}–${policy.endTime} น.`;

  if (policy.vacationMode) {
    return {
      isOpenNow: false,
      shouldQueue: policy.allowQueueOutsideHours,
      reasonTh: 'ครูเปิดโหมดพักการตอบข้อความชั่วคราว',
      windowLabelTh,
      nextWindowLabelTh: `เปิดทำการ ${windowLabelTh}`,
    };
  }

  const isAllowedDay = policy.allowedDays.includes(weekday);
  const inTimeWindow = hhmm >= policy.startTime && hhmm <= policy.endTime;

  if (isAllowedDay && inTimeWindow) {
    return {
      isOpenNow: true,
      shouldQueue: false,
      reasonTh: 'อยู่ในเวลาทำการของครู ส่งข้อความได้ทันที',
      windowLabelTh,
      nextWindowLabelTh: 'กำลังเปิดให้ติดต่อ',
    };
  }

  return {
    isOpenNow: false,
    shouldQueue: policy.allowQueueOutsideHours,
    reasonTh: !isAllowedDay
      ? `วันนี้ (${WEEKDAY_LABELS_TH[weekday]}) อยู่นอกวันทำการของครู`
      : `เวลาปัจจุบัน (${hhmm} น.) อยู่นอกช่วงเวลาติดต่อ (${policy.startTime}–${policy.endTime} น.)`,
    windowLabelTh,
    nextWindowLabelTh: `จะแจ้งเตือนครูเมื่อถึงเวลา ${policy.startTime} น. ของวันทำการถัดไป`,
  };
}

export function hasAppointmentTimeConflict(
  existingAppointments: ParentAppointment[],
  candidate: {
    id?: string;
    teacherId: string;
    appointmentDate: string;
    startTime: string;
    endTime: string;
  }
): ParentAppointment | undefined {
  return existingAppointments.find((apt) => {
    if (candidate.id && apt.id === candidate.id) return false;
    if (apt.status === 'cancelled') return false;
    if (apt.teacherId !== candidate.teacherId) return false;
    if (apt.appointmentDate !== candidate.appointmentDate) return false;
    return candidate.startTime < apt.endTime && candidate.endTime > apt.startTime;
  });
}

function readLocal<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

async function getAccessToken(): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data } = await client.auth.getSession();
  return data.session?.access_token || null;
}

export async function loadParentChatWorkspace(schoolId: string): Promise<{
  officeHours: TeacherOfficeHoursPolicy[];
  threads: ParentTeacherThread[];
  messagesByThread: Record<string, ParentTeacherMessage[]>;
  appointments: ParentAppointment[];
}> {
  const cachedOh = readLocal<TeacherOfficeHoursPolicy[]>(`${OFFICE_HOURS_KEY}${schoolId}`, []);
  const cachedThreads = readLocal<ParentTeacherThread[]>(`${THREADS_KEY}${schoolId}`, []);
  const cachedMessages = readLocal<Record<string, ParentTeacherMessage[]>>(`${MESSAGES_KEY}${schoolId}`, {});
  const cachedAppointments = readLocal<ParentAppointment[]>(`${APPOINTMENTS_KEY}${schoolId}`, []);

  const token = await getAccessToken();
  if (!token) {
    return {
      officeHours: cachedOh,
      threads: cachedThreads,
      messagesByThread: cachedMessages,
      appointments: cachedAppointments,
    };
  }

  try {
    const [threadsResp, apptsResp] = await Promise.all([
      fetch(`/api/parent-chat/workspace?schoolId=${encodeURIComponent(schoolId)}`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
      fetch(`/api/parent-chat/appointments?schoolId=${encodeURIComponent(schoolId)}`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
    ]);

    if (!threadsResp.ok) {
      return {
        officeHours: cachedOh,
        threads: cachedThreads,
        messagesByThread: cachedMessages,
        appointments: cachedAppointments,
      };
    }

    const wsData = (await threadsResp.json().catch(() => null)) as {
      officeHours?: TeacherOfficeHoursPolicy[];
      threads?: ParentTeacherThread[];
      messagesByThread?: Record<string, ParentTeacherMessage[]>;
    } | null;
    const apptData = apptsResp.ok
      ? ((await apptsResp.json().catch(() => null)) as { appointments?: ParentAppointment[] } | null)
      : null;

    const officeHours = Array.isArray(wsData?.officeHours) ? wsData.officeHours : cachedOh;
    const threads = Array.isArray(wsData?.threads) ? wsData.threads : cachedThreads;
    const messagesByThread = wsData?.messagesByThread || cachedMessages;
    const appointments = Array.isArray(apptData?.appointments) ? apptData.appointments : cachedAppointments;

    writeLocal(`${OFFICE_HOURS_KEY}${schoolId}`, officeHours);
    writeLocal(`${THREADS_KEY}${schoolId}`, threads);
    writeLocal(`${MESSAGES_KEY}${schoolId}`, messagesByThread);
    writeLocal(`${APPOINTMENTS_KEY}${schoolId}`, appointments);

    return { officeHours, threads, messagesByThread, appointments };
  } catch {
    return {
      officeHours: cachedOh,
      threads: cachedThreads,
      messagesByThread: cachedMessages,
      appointments: cachedAppointments,
    };
  }
}

export async function saveTeacherOfficeHoursPolicy(
  policy: TeacherOfficeHoursPolicy
): Promise<TeacherOfficeHoursPolicy> {
  const existing = readLocal<TeacherOfficeHoursPolicy[]>(`${OFFICE_HOURS_KEY}${policy.schoolId}`, []);
  const next = [policy, ...existing.filter((p) => p.teacherId !== policy.teacherId)];
  writeLocal(`${OFFICE_HOURS_KEY}${policy.schoolId}`, next);

  const token = await getAccessToken();
  if (token) {
    const resp = await fetch('/api/parent-chat/office-hours', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(policy),
    });
    if (!resp.ok) {
      const err = (await resp.json().catch(() => null)) as { message?: string } | null;
      throw new Error(err?.message || 'บันทึกเวลาทำการครูไม่สำเร็จ');
    }
  }
  return policy;
}

export async function sendParentTeacherMessage(params: {
  schoolId: string;
  studentId: string;
  studentName: string;
  gradeRoom: string;
  teacherId: string;
  teacherName: string;
  senderRole: 'teacher' | 'admin' | 'parent';
  senderName: string;
  subjectTh?: string;
  body: string;
  policy: TeacherOfficeHoursPolicy;
}): Promise<{
  thread: ParentTeacherThread;
  message: ParentTeacherMessage;
}> {
  const cleanBody = params.body.trim();
  if (!cleanBody) throw new Error('กรุณากรอกข้อความก่อนส่ง');

  const token = await getAccessToken();
  if (token) {
    const resp = await fetch('/api/parent-chat/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        schoolId: params.schoolId,
        studentId: params.studentId,
        studentName: params.studentName,
        gradeRoom: params.gradeRoom,
        teacherId: params.teacherId,
        teacherName: params.teacherName,
        subjectTh: params.subjectTh,
        body: cleanBody,
      }),
    });
    const data = (await resp.json().catch(() => null)) as {
      ok?: boolean;
      message?: ParentTeacherMessage;
      thread?: ParentTeacherThread;
      error?: string;
      reason?: string;
    } | null;
    if (!resp.ok || !data?.ok || !data.thread || !data.message) {
      throw new Error(data?.reason || data?.error || 'ส่งข้อความไม่สำเร็จ');
    }
    return { thread: data.thread, message: data.message };
  }

  // Local fallback with client-side office hours evaluation
  const evaluation =
    params.senderRole === 'parent'
      ? evaluateTeacherOfficeHours(params.policy)
      : { isOpenNow: true, shouldQueue: false, windowLabelTh: '', nextWindowLabelTh: '' };

  if (params.senderRole === 'parent' && !evaluation.isOpenNow && !params.policy.allowQueueOutsideHours) {
    throw new Error(`ขณะนี้อยู่นอกเวลาทำการ (${evaluation.windowLabelTh}) และครูปิดการฝากข้อความนอกเวลา`);
  }

  const now = new Date().toISOString();
  const threadId = `thr_${params.schoolId}_${params.studentId}_${params.teacherId}`;
  const threads = readLocal<ParentTeacherThread[]>(`${THREADS_KEY}${params.schoolId}`, []);
  const existingThread = threads.find((t) => t.id === threadId);

  const thread: ParentTeacherThread = {
    id: threadId,
    schoolId: params.schoolId,
    studentId: params.studentId,
    studentName: params.studentName,
    gradeRoom: params.gradeRoom,
    teacherId: params.teacherId,
    teacherName: params.teacherName,
    parentName: params.senderRole === 'parent' ? params.senderName : existingThread?.parentName || 'ผู้ปกครอง',
    subjectTh: params.subjectTh || existingThread?.subjectTh || 'ติดต่อสื่อสารครูประจำชั้น',
    lastMessagePreview: cleanBody.slice(0, 80),
    lastMessageAt: now,
    unreadForTeacher:
      params.senderRole === 'parent' ? (existingThread?.unreadForTeacher || 0) + 1 : 0,
    unreadForParent:
      params.senderRole !== 'parent' ? (existingThread?.unreadForParent || 0) + 1 : 0,
    createdAt: existingThread?.createdAt || now,
  };

  const message: ParentTeacherMessage = {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    threadId,
    schoolId: params.schoolId,
    studentId: params.studentId,
    senderRole: params.senderRole,
    senderName: params.senderName,
    body: cleanBody,
    deliveryStatus: params.senderRole === 'parent' && !evaluation.isOpenNow ? 'queued' : 'delivered',
    queuedUntilLabel:
      params.senderRole === 'parent' && !evaluation.isOpenNow ? evaluation.nextWindowLabelTh : undefined,
    createdAt: now,
  };

  writeLocal(`${THREADS_KEY}${params.schoolId}`, [thread, ...threads.filter((t) => t.id !== threadId)]);
  const messagesByThread = readLocal<Record<string, ParentTeacherMessage[]>>(`${MESSAGES_KEY}${params.schoolId}`, {});
  messagesByThread[threadId] = [...(messagesByThread[threadId] || []), message];
  writeLocal(`${MESSAGES_KEY}${params.schoolId}`, messagesByThread);

  return { thread, message };
}

export async function createParentAppointment(params: {
  schoolId: string;
  studentId: string;
  studentName: string;
  gradeRoom: string;
  teacherId: string;
  teacherName: string;
  parentName: string;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  meetingMode: 'in_person' | 'online_call' | 'phone';
  topic: string;
  notes?: string;
  locationOrLink?: string;
  existingAppointments: ParentAppointment[];
}): Promise<ParentAppointment> {
  if (params.startTime >= params.endTime) {
    throw new Error('เวลาสิ้นสุดต้องมากกว่าเวลาเริ่มต้น');
  }
  const conflict = hasAppointmentTimeConflict(params.existingAppointments, {
    teacherId: params.teacherId,
    appointmentDate: params.appointmentDate,
    startTime: params.startTime,
    endTime: params.endTime,
  });
  if (conflict) {
    throw new Error(
      `ครูมีนัดหมายอื่นในช่วง ${conflict.startTime}–${conflict.endTime} น. แล้ว กรุณาเลือกเวลาใหม่`
    );
  }

  const token = await getAccessToken();
  if (token) {
    const resp = await fetch('/api/parent-chat/appointments', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(params),
    });
    const data = (await resp.json().catch(() => null)) as {
      ok?: boolean;
      appointment?: ParentAppointment;
      message?: string;
    } | null;
    if (!resp.ok || !data?.ok || !data.appointment) {
      throw new Error(data?.message || 'จองเวลานัดหมายไม่สำเร็จ');
    }
    return data.appointment;
  }

  const now = new Date().toISOString();
  const appointment: ParentAppointment = {
    id: `apt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    schoolId: params.schoolId,
    studentId: params.studentId,
    studentName: params.studentName,
    gradeRoom: params.gradeRoom,
    teacherId: params.teacherId,
    teacherName: params.teacherName,
    parentName: params.parentName || 'ผู้ปกครอง',
    appointmentDate: params.appointmentDate,
    startTime: params.startTime,
    endTime: params.endTime,
    meetingMode: params.meetingMode,
    topic: params.topic,
    notes: params.notes,
    locationOrLink: params.locationOrLink,
    status: 'requested',
    createdAt: now,
    updatedAt: now,
  };
  const existing = readLocal<ParentAppointment[]>(`${APPOINTMENTS_KEY}${params.schoolId}`, []);
  writeLocal(`${APPOINTMENTS_KEY}${params.schoolId}`, [appointment, ...existing]);
  return appointment;
}

export async function updateParentAppointmentStatus(params: {
  schoolId: string;
  appointmentId: string;
  status: ParentAppointmentStatus;
  locationOrLink?: string;
}): Promise<ParentAppointment | null> {
  const token = await getAccessToken();
  if (token) {
    const resp = await fetch(`/api/parent-chat/appointments/${encodeURIComponent(params.appointmentId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        schoolId: params.schoolId,
        status: params.status,
        locationOrLink: params.locationOrLink,
      }),
    });
    const data = (await resp.json().catch(() => null)) as {
      ok?: boolean;
      appointment?: ParentAppointment;
      message?: string;
    } | null;
    if (!resp.ok || !data?.ok) {
      throw new Error(data?.message || 'อัปเดตสถานะนัดหมายไม่สำเร็จ');
    }
    return data.appointment || null;
  }

  const existing = readLocal<ParentAppointment[]>(`${APPOINTMENTS_KEY}${params.schoolId}`, []);
  let updated: ParentAppointment | null = null;
  const next = existing.map((a) => {
    if (a.id !== params.appointmentId) return a;
    updated = {
      ...a,
      status: params.status,
      locationOrLink: params.locationOrLink ?? a.locationOrLink,
      updatedAt: new Date().toISOString(),
    };
    return updated;
  });
  writeLocal(`${APPOINTMENTS_KEY}${params.schoolId}`, next);
  return updated;
}
