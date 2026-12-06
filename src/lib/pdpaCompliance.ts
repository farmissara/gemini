import type {
  PdpaConsentStatus,
  PdpaPurposeKey,
  Student,
  StudentPdpaConsentRecord,
  UserRole,
} from '../types';
import { appendAuditLog } from './auditLog';
import { getSupabaseClient, isMissingTableError } from './supabase';

const PDPA_STORAGE_PREFIX = 'baanpakkru_pdpa_consents_v1_';
const RECENT_AUDIT_THROTTLE = new Map<string, number>();

export interface PdpaPurposeMeta {
  key: PdpaPurposeKey;
  labelTh: string;
  labelEn: string;
  descTh: string;
  sensitivity: 'high' | 'medium';
}

export const PDPA_PURPOSES: PdpaPurposeMeta[] = [
  {
    key: 'health_sdq',
    labelTh: 'ข้อมูลสุขภาพ ห้องพยาบาล และแบบประเมิน SDQ',
    labelEn: 'Health, Infirmary & SDQ Screening',
    descTh: 'บันทึกอาการเจ็บป่วย การจ่ายยา แพ้ยา และผลคัดกรองสุขภาพจิต/พฤติกรรม (ข้อมูลอ่อนไหว ม.26)',
    sensitivity: 'high',
  },
  {
    key: 'photo_attendance',
    labelTh: 'ภาพถ่ายเช็กชื่อและกิจกรรมโรงเรียน',
    labelEn: 'Selfie Check-in & Campus Photos',
    descTh: 'ภาพถ่ายยืนยันตัวตนเข้าเรียนและภาพกิจกรรมเพื่อแจ้งผู้ปกครอง (ลบอัตโนมัติตามนโยบาย)',
    sensitivity: 'medium',
  },
  {
    key: 'official_id_moe',
    labelTh: 'เลขบัตรประชาชน 13 หลัก และเอกสารราชการ ปพ./DMC',
    labelEn: 'National ID & Official MOE Records',
    descTh: 'ใช้เพื่อออกเอกสาร ปพ.1–ปพ.8 และการส่งข้อมูลตามกฎหมายการศึกษาต่อ สพฐ./สทศ.',
    sensitivity: 'high',
  },
  {
    key: 'external_ai',
    labelTh: 'การวิเคราะห์การเรียนรู้ด้วย AI ภายในโรงเรียน',
    labelEn: 'School AI Learning Analytics',
    descTh: 'ประมวลผลคะแนนและจุดอ่อนรายวิชาเพื่อจัดแผนซ่อมเสริมและแนะแนวอาชีพ',
    sensitivity: 'medium',
  },
];

export const DEFAULT_PDPA_PURPOSES: Record<PdpaPurposeKey, PdpaConsentStatus> = {
  health_sdq: 'pending',
  photo_attendance: 'pending',
  official_id_moe: 'pending',
  external_ai: 'pending',
};

export function maskNationalId(nationalId?: string): string {
  const digits = String(nationalId || '').replace(/\D/g, '');
  if (!digits) return '-';
  if (digits.length < 6) return '••••••';
  if (digits.length === 13) {
    return `${digits[0]}-xxxx-xxxxx-${digits.slice(10, 12)}-${digits[12]}`;
  }
  return `${digits.slice(0, 2)}${'x'.repeat(Math.max(2, digits.length - 4))}${digits.slice(-2)}`;
}

function readLocalConsents(schoolId: string): StudentPdpaConsentRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(`${PDPA_STORAGE_PREFIX}${schoolId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalConsents(schoolId: string, records: StudentPdpaConsentRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${PDPA_STORAGE_PREFIX}${schoolId}`, JSON.stringify(records));
  } catch {
    // ignore storage quota errors
  }
}

export async function loadPdpaConsents(schoolId: string): Promise<StudentPdpaConsentRecord[]> {
  const local = readLocalConsents(schoolId);
  const client = getSupabaseClient();
  if (!client || !schoolId || schoolId === 'default-school') return local;
  try {
    const { data, error } = await client
      .from('school_pdpa_consents')
      .select('*')
      .eq('school_id', schoolId);
    if (error) {
      if (!isMissingTableError(error)) console.warn('[PDPA] load failed:', error.message);
      return local;
    }
    const mapped: StudentPdpaConsentRecord[] = (data || []).map((r: any) => ({
      id: String(r.id),
      schoolId: String(r.school_id),
      studentId: String(r.student_id),
      guardianName: String(r.guardian_name || ''),
      guardianRelation: String(r.guardian_relation || 'ผู้ปกครอง'),
      purposes: { ...DEFAULT_PDPA_PURPOSES, ...(r.purposes || {}) },
      consentDate: String(r.consent_date || new Date().toISOString().slice(0, 10)),
      note: r.note || undefined,
      updatedBy: String(r.updated_by || ''),
      updatedAt: String(r.updated_at || new Date().toISOString()),
    }));
    writeLocalConsents(schoolId, mapped);
    return mapped;
  } catch {
    return local;
  }
}

export async function savePdpaConsent(
  record: StudentPdpaConsentRecord,
  actor?: { name: string; role: UserRole }
): Promise<{ records: StudentPdpaConsentRecord[]; persistence: 'synced' | 'local-only' }> {
  const hasSchoolDatabase = Boolean(record.schoolId && record.schoolId !== 'default-school');
  const client = hasSchoolDatabase ? getSupabaseClient() : null;

  if (hasSchoolDatabase && client) {
    const { error } = await client.from('school_pdpa_consents').upsert(
      {
        id: record.id,
        school_id: record.schoolId,
        student_id: record.studentId,
        guardian_name: record.guardianName,
        guardian_relation: record.guardianRelation,
        purposes: record.purposes,
        consent_date: record.consentDate,
        note: record.note || null,
        updated_by: record.updatedBy,
        updated_at: record.updatedAt,
      },
      { onConflict: 'school_id,student_id' }
    );
    if (error) {
      throw new Error(`ไม่สามารถบันทึกความยินยอมลงฐานข้อมูลโรงเรียนได้: ${error.message}`);
    }
  }

  const existing = readLocalConsents(record.schoolId);
  const updated = [
    record,
    ...existing.filter((item) => item.studentId !== record.studentId),
  ];
  writeLocalConsents(record.schoolId, updated);

  if (actor) {
    appendAuditLog(record.schoolId, {
      actorName: actor.name,
      actorRole: actor.role,
      actionType: 'pdpa_consent_updated',
      targetLabel: `PDPA: ${record.studentId}`,
      details: `อัปเดตความยินยอม PDPA โดย ${record.guardianName || 'ผู้ปกครอง'} (สุขภาพ/SDQ=${record.purposes.health_sdq}, ภาพถ่าย=${record.purposes.photo_attendance}, เลขบัตรฯ/ปพ.=${record.purposes.official_id_moe}, AI=${record.purposes.external_ai})`,
    });
  }

  return { records: updated, persistence: hasSchoolDatabase && client ? 'synced' : 'local-only' };
}

export function logSensitiveDataAccess(params: {
  schoolId: string;
  actorName: string;
  actorRole: UserRole;
  action: 'sensitive_data_view' | 'sensitive_data_export';
  targetLabel: string;
  details: string;
  throttleKey?: string;
}): void {
  const key = params.throttleKey || `${params.schoolId}:${params.actorName}:${params.action}:${params.targetLabel}`;
  const now = Date.now();
  const lastAt = RECENT_AUDIT_THROTTLE.get(key) || 0;
  if (now - lastAt < 30_000) return;
  RECENT_AUDIT_THROTTLE.set(key, now);

  appendAuditLog(params.schoolId, {
    actorName: params.actorName,
    actorRole: params.actorRole,
    actionType: params.action,
    targetLabel: params.targetLabel,
    details: params.details,
  });
}

export interface PdpaSummaryMetrics {
  totalStudents: number;
  recordedCount: number;
  coveragePercent: number;
  byPurpose: Record<PdpaPurposeKey, { granted: number; withdrawn: number; pending: number }>;
}

export function computePdpaSummary(
  students: Student[],
  consents: StudentPdpaConsentRecord[]
): PdpaSummaryMetrics {
  const map = new Map(consents.map((c) => [c.studentId, c]));
  const byPurpose: PdpaSummaryMetrics['byPurpose'] = {
    health_sdq: { granted: 0, withdrawn: 0, pending: 0 },
    photo_attendance: { granted: 0, withdrawn: 0, pending: 0 },
    official_id_moe: { granted: 0, withdrawn: 0, pending: 0 },
    external_ai: { granted: 0, withdrawn: 0, pending: 0 },
  };
  let recordedCount = 0;

  for (const s of students) {
    const rec = map.get(s.id);
    if (rec) recordedCount += 1;
    const purposes = rec?.purposes || DEFAULT_PDPA_PURPOSES;
    for (const p of PDPA_PURPOSES) {
      const status = purposes[p.key] || 'pending';
      byPurpose[p.key][status] += 1;
    }
  }

  const totalStudents = students.length;
  return {
    totalStudents,
    recordedCount,
    coveragePercent: totalStudents > 0 ? Math.round((recordedCount / totalStudents) * 100) : 100,
    byPurpose,
  };
}
