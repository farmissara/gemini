import type {
  AdmissionApplicant,
  LeaveRequest,
  LibraryBook,
  LibraryLoan,
  SchoolAsset,
  Student,
  Teacher,
  TeacherDutyShift,
} from '../types';
import { getSupabaseClient, isMissingTableError } from './supabase';

const DUTY_PREFIX = 'baanpakkru_duty_shifts_v1_';
const LIBRARY_BOOKS_PREFIX = 'baanpakkru_library_books_v1_';
const LIBRARY_LOANS_PREFIX = 'baanpakkru_library_loans_v1_';
const ASSETS_PREFIX = 'baanpakkru_school_assets_v1_';
const ADMISSIONS_PREFIX = 'baanpakkru_admissions_v1_';
const TEACHER_HR_META_PREFIX = 'baanpakkru_teacher_hr_meta_v1_';

export const DEFAULT_TEACHER_LEAVE_QUOTAS = {
  sickDays: 60,
  personalDays: 15,
  vacationDays: 10,
  otherDays: 30,
};

export interface TeacherHrMeta {
  teacherId: string;
  teacherLicenseExpiry?: string;
  employmentType?: Teacher['employmentType'];
  startWorkingDate?: string;
  annualLeaveQuotas?: Teacher['annualLeaveQuotas'];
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
    // ignore storage quota errors
  }
}

// =========================================================
// 1. Teacher License Expiry & Annual Leave Quota Helpers
// =========================================================

export interface LicenseExpiryAnalysis {
  status: 'valid' | 'expiring_soon' | 'expired' | 'unspecified';
  daysRemaining: number | null;
  labelTh: string;
}

export function analyzeTeacherLicenseExpiry(
  expiryDate?: string,
  referenceDate: Date = new Date()
): LicenseExpiryAnalysis {
  if (!expiryDate || !/^\d{4}-\d{2}-\d{2}/.test(expiryDate)) {
    return { status: 'unspecified', daysRemaining: null, labelTh: 'ยังไม่ระบุวันหมดอายุ' };
  }
  const expiry = new Date(`${expiryDate.slice(0, 10)}T00:00:00`);
  const ref = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  if (Number.isNaN(expiry.getTime())) {
    return { status: 'unspecified', daysRemaining: null, labelTh: 'รูปแบบวันที่ไม่ถูกต้อง' };
  }
  const diffDays = Math.ceil((expiry.getTime() - ref.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return {
      status: 'expired',
      daysRemaining: diffDays,
      labelTh: `หมดอายุแล้ว (${Math.abs(diffDays)} วัน)`,
    };
  }
  if (diffDays <= 180) {
    return {
      status: 'expiring_soon',
      daysRemaining: diffDays,
      labelTh: `ใกล้หมดอายุ (${diffDays} วัน)`,
    };
  }
  return {
    status: 'valid',
    daysRemaining: diffDays,
    labelTh: `ปกติ (เหลือ ${diffDays} วัน)`,
  };
}

export interface TeacherLeaveQuotaSummary {
  sickQuota: number;
  sickUsed: number;
  sickRemaining: number;
  personalQuota: number;
  personalUsed: number;
  personalRemaining: number;
  vacationQuota: number;
  vacationUsed: number;
  vacationRemaining: number;
  otherQuota: number;
  otherUsed: number;
  otherRemaining: number;
  totalUsedDays: number;
}

function countInclusiveDays(startDate: string, endDate: string): number {
  const s = new Date(`${startDate.slice(0, 10)}T00:00:00`);
  const e = new Date(`${endDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return 1;
  return Math.max(1, Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1);
}

export function calculateTeacherLeaveQuotaSummary(
  teacher: Teacher,
  leaveRequests: LeaveRequest[]
): TeacherLeaveQuotaSummary {
  const quotas = {
    ...DEFAULT_TEACHER_LEAVE_QUOTAS,
    ...(teacher.annualLeaveQuotas || {}),
  };
  const vacationQuota = quotas.vacationDays ?? DEFAULT_TEACHER_LEAVE_QUOTAS.vacationDays;
  let sickUsed = 0;
  let personalUsed = 0;
  let vacationUsed = 0;
  let otherUsed = 0;

  for (const req of leaveRequests) {
    if (req.status !== 'approved') continue;
    const matchesTeacher =
      req.userRole === 'teacher' &&
      (req.userId === teacher.id ||
        (Boolean(teacher.fullNameTh) && req.userName === teacher.fullNameTh));
    if (!matchesTeacher) continue;

    const days = countInclusiveDays(req.startDate, req.endDate);
    if (req.leaveType === 'sick') sickUsed += days;
    else if (req.leaveType === 'personal') personalUsed += days;
    else if (req.leaveType === 'vacation') vacationUsed += days;
    else otherUsed += days;
  }

  return {
    sickQuota: quotas.sickDays,
    sickUsed,
    sickRemaining: Math.max(0, quotas.sickDays - sickUsed),
    personalQuota: quotas.personalDays,
    personalUsed,
    personalRemaining: Math.max(0, quotas.personalDays - personalUsed),
    vacationQuota,
    vacationUsed,
    vacationRemaining: Math.max(0, vacationQuota - vacationUsed),
    otherQuota: quotas.otherDays,
    otherUsed,
    otherRemaining: Math.max(0, quotas.otherDays - otherUsed),
    totalUsedDays: sickUsed + personalUsed + vacationUsed + otherUsed,
  };
}

export function saveTeacherHrMetaCache(schoolId: string, teacher: Teacher): void {
  const map = readLocal<Record<string, TeacherHrMeta>>(`${TEACHER_HR_META_PREFIX}${schoolId}`, {});
  map[teacher.id] = {
    teacherId: teacher.id,
    teacherLicenseExpiry: teacher.teacherLicenseExpiry,
    employmentType: teacher.employmentType,
    startWorkingDate: teacher.startWorkingDate,
    annualLeaveQuotas: teacher.annualLeaveQuotas,
  };
  writeLocal(`${TEACHER_HR_META_PREFIX}${schoolId}`, map);
}

export function mergeTeachersWithHrCache(schoolId: string, teachers: Teacher[]): Teacher[] {
  const map = readLocal<Record<string, TeacherHrMeta>>(`${TEACHER_HR_META_PREFIX}${schoolId}`, {});
  return teachers.map((t) => {
    const cached = map[t.id];
    if (!cached) return t;
    return {
      ...t,
      teacherLicenseExpiry: t.teacherLicenseExpiry || cached.teacherLicenseExpiry,
      employmentType: t.employmentType || cached.employmentType,
      startWorkingDate: t.startWorkingDate || cached.startWorkingDate,
      annualLeaveQuotas: t.annualLeaveQuotas || cached.annualLeaveQuotas,
    };
  });
}

// =========================================================
// 2. Teacher Duty Roster
// =========================================================

export async function loadTeacherDutyShifts(schoolId: string): Promise<TeacherDutyShift[]> {
  const local = readLocal<TeacherDutyShift[]>(`${DUTY_PREFIX}${schoolId}`, []);
  const client = getSupabaseClient();
  if (!client || !schoolId || schoolId === 'default-school') return local;
  try {
    const { data, error } = await client
      .from('school_hr_duty_shifts')
      .select('*')
      .eq('school_id', schoolId)
      .order('shift_date', { ascending: false });
    if (error) {
      if (!isMissingTableError(error)) console.warn('[DutyRoster] load failed:', error.message);
      return local;
    }
    const mapped: TeacherDutyShift[] = (data || []).map((r: any) => ({
      id: String(r.id),
      schoolId: String(r.school_id),
      date: String(r.shift_date),
      shiftNameTh: String(r.shift_name_th || ''),
      locationTh: String(r.location_th || ''),
      roleInShift: (r.role_in_shift || 'gate') as TeacherDutyShift['roleInShift'],
      teacherId: String(r.teacher_id || ''),
      teacherName: String(r.teacher_name || ''),
      timeRange: String(r.time_range || '07:00 - 08:30'),
      status: (r.status || 'scheduled') as TeacherDutyShift['status'],
      notes: r.notes || undefined,
      updatedAt: String(r.updated_at || new Date().toISOString()),
    }));
    writeLocal(`${DUTY_PREFIX}${schoolId}`, mapped);
    return mapped;
  } catch {
    return local;
  }
}

export async function saveTeacherDutyShift(shift: TeacherDutyShift): Promise<TeacherDutyShift[]> {
  const existing = readLocal<TeacherDutyShift[]>(`${DUTY_PREFIX}${shift.schoolId}`, []);
  const updated = [shift, ...existing.filter((item) => item.id !== shift.id)];
  writeLocal(`${DUTY_PREFIX}${shift.schoolId}`, updated);

  const client = getSupabaseClient();
  if (client && shift.schoolId && shift.schoolId !== 'default-school') {
    const { error } = await client.from('school_hr_duty_shifts').upsert({
      id: shift.id,
      school_id: shift.schoolId,
      shift_date: shift.date,
      shift_name_th: shift.shiftNameTh,
      location_th: shift.locationTh,
      role_in_shift: shift.roleInShift,
      teacher_id: shift.teacherId,
      teacher_name: shift.teacherName,
      time_range: shift.timeRange,
      status: shift.status,
      notes: shift.notes || null,
      updated_at: shift.updatedAt,
    });
    if (error && !isMissingTableError(error)) {
      console.warn('[DutyRoster] upsert failed:', error.message);
    }
  }
  return updated;
}

export async function deleteTeacherDutyShift(schoolId: string, shiftId: string): Promise<TeacherDutyShift[]> {
  const existing = readLocal<TeacherDutyShift[]>(`${DUTY_PREFIX}${schoolId}`, []);
  const updated = existing.filter((item) => item.id !== shiftId);
  writeLocal(`${DUTY_PREFIX}${schoolId}`, updated);

  const client = getSupabaseClient();
  if (client && schoolId && schoolId !== 'default-school') {
    await client.from('school_hr_duty_shifts').delete().eq('school_id', schoolId).eq('id', shiftId);
  }
  return updated;
}

// =========================================================
// 3. Library Books & Loans
// =========================================================

export async function loadLibraryData(schoolId: string): Promise<{ books: LibraryBook[]; loans: LibraryLoan[] }> {
  const localBooks = readLocal<LibraryBook[]>(`${LIBRARY_BOOKS_PREFIX}${schoolId}`, []);
  const localLoans = readLocal<LibraryLoan[]>(`${LIBRARY_LOANS_PREFIX}${schoolId}`, []);
  const client = getSupabaseClient();
  if (!client || !schoolId || schoolId === 'default-school') {
    return { books: localBooks, loans: localLoans };
  }
  try {
    const [booksRes, loansRes] = await Promise.all([
      client.from('school_library_books').select('*').eq('school_id', schoolId).order('title'),
      client.from('school_library_loans').select('*').eq('school_id', schoolId).order('borrowed_at', { ascending: false }),
    ]);
    if (booksRes.error && isMissingTableError(booksRes.error)) {
      return { books: localBooks, loans: localLoans };
    }
    const books: LibraryBook[] = (booksRes.data || []).map((r: any) => ({
      id: String(r.id),
      schoolId: String(r.school_id),
      isbn: String(r.isbn || ''),
      title: String(r.title || ''),
      author: String(r.author || ''),
      category: String(r.category || 'ทั่วไป'),
      shelfCode: String(r.shelf_code || ''),
      totalCopies: Number(r.total_copies || 1),
      availableCopies: Number(r.available_copies ?? 1),
      updatedAt: String(r.updated_at || new Date().toISOString()),
    }));
    const loans: LibraryLoan[] = (loansRes.data || []).map((r: any) => ({
      id: String(r.id),
      schoolId: String(r.school_id),
      bookId: String(r.book_id),
      bookTitle: String(r.book_title || ''),
      borrowerType: (r.borrower_type || 'student') as LibraryLoan['borrowerType'],
      borrowerId: String(r.borrower_id),
      borrowerName: String(r.borrower_name || ''),
      borrowedAt: String(r.borrowed_at),
      dueAt: String(r.due_at),
      returnedAt: r.returned_at || undefined,
      status: (r.status || 'borrowed') as LibraryLoan['status'],
      notes: r.notes || undefined,
    }));
    writeLocal(`${LIBRARY_BOOKS_PREFIX}${schoolId}`, books);
    writeLocal(`${LIBRARY_LOANS_PREFIX}${schoolId}`, loans);
    return { books, loans };
  } catch {
    return { books: localBooks, loans: localLoans };
  }
}

export async function saveLibraryBook(book: LibraryBook): Promise<LibraryBook[]> {
  const existing = readLocal<LibraryBook[]>(`${LIBRARY_BOOKS_PREFIX}${book.schoolId}`, []);
  const updated = [book, ...existing.filter((b) => b.id !== book.id)];
  writeLocal(`${LIBRARY_BOOKS_PREFIX}${book.schoolId}`, updated);

  const client = getSupabaseClient();
  if (client && book.schoolId && book.schoolId !== 'default-school') {
    await client.from('school_library_books').upsert({
      id: book.id,
      school_id: book.schoolId,
      isbn: book.isbn,
      title: book.title,
      author: book.author,
      category: book.category,
      shelf_code: book.shelfCode,
      total_copies: book.totalCopies,
      available_copies: book.availableCopies,
      updated_at: book.updatedAt,
    });
  }
  return updated;
}

export async function saveLibraryLoan(loan: LibraryLoan): Promise<LibraryLoan[]> {
  const existing = readLocal<LibraryLoan[]>(`${LIBRARY_LOANS_PREFIX}${loan.schoolId}`, []);
  const updated = [loan, ...existing.filter((l) => l.id !== loan.id)];
  writeLocal(`${LIBRARY_LOANS_PREFIX}${loan.schoolId}`, updated);

  const client = getSupabaseClient();
  if (client && loan.schoolId && loan.schoolId !== 'default-school') {
    await client.from('school_library_loans').upsert({
      id: loan.id,
      school_id: loan.schoolId,
      book_id: loan.bookId,
      book_title: loan.bookTitle,
      borrower_type: loan.borrowerType,
      borrower_id: loan.borrowerId,
      borrower_name: loan.borrowerName,
      borrowed_at: loan.borrowedAt,
      due_at: loan.dueAt,
      returned_at: loan.returnedAt || null,
      status: loan.status,
      notes: loan.notes || null,
    });
  }
  return updated;
}

// =========================================================
// 4. School Assets & Inventory
// =========================================================

export async function loadSchoolAssets(schoolId: string): Promise<SchoolAsset[]> {
  const local = readLocal<SchoolAsset[]>(`${ASSETS_PREFIX}${schoolId}`, []);
  const client = getSupabaseClient();
  if (!client || !schoolId || schoolId === 'default-school') return local;
  try {
    const { data, error } = await client
      .from('school_assets')
      .select('*')
      .eq('school_id', schoolId)
      .order('asset_code');
    if (error) {
      if (!isMissingTableError(error)) console.warn('[Assets] load failed:', error.message);
      return local;
    }
    const mapped: SchoolAsset[] = (data || []).map((r: any) => ({
      id: String(r.id),
      schoolId: String(r.school_id),
      assetCode: String(r.asset_code || ''),
      name: String(r.name || ''),
      category: (r.category || 'education') as SchoolAsset['category'],
      location: String(r.location || ''),
      custodianName: String(r.custodian_name || ''),
      acquiredDate: String(r.acquired_date || ''),
      unitValue: Number(r.unit_value || 0),
      quantity: Number(r.quantity || 1),
      condition: (r.condition || 'normal') as SchoolAsset['condition'],
      notes: r.notes || undefined,
      updatedAt: String(r.updated_at || new Date().toISOString()),
    }));
    writeLocal(`${ASSETS_PREFIX}${schoolId}`, mapped);
    return mapped;
  } catch {
    return local;
  }
}

export async function saveSchoolAsset(asset: SchoolAsset): Promise<SchoolAsset[]> {
  const existing = readLocal<SchoolAsset[]>(`${ASSETS_PREFIX}${asset.schoolId}`, []);
  const updated = [asset, ...existing.filter((a) => a.id !== asset.id)];
  writeLocal(`${ASSETS_PREFIX}${asset.schoolId}`, updated);

  const client = getSupabaseClient();
  if (client && asset.schoolId && asset.schoolId !== 'default-school') {
    await client.from('school_assets').upsert({
      id: asset.id,
      school_id: asset.schoolId,
      asset_code: asset.assetCode,
      name: asset.name,
      category: asset.category,
      location: asset.location,
      custodian_name: asset.custodianName,
      acquired_date: asset.acquiredDate || null,
      unit_value: asset.unitValue,
      quantity: asset.quantity,
      condition: asset.condition,
      notes: asset.notes || null,
      updated_at: asset.updatedAt,
    });
  }
  return updated;
}

export async function deleteSchoolAsset(schoolId: string, assetId: string): Promise<SchoolAsset[]> {
  const existing = readLocal<SchoolAsset[]>(`${ASSETS_PREFIX}${schoolId}`, []);
  const updated = existing.filter((a) => a.id !== assetId);
  writeLocal(`${ASSETS_PREFIX}${schoolId}`, updated);

  const client = getSupabaseClient();
  if (client && schoolId && schoolId !== 'default-school') {
    await client.from('school_assets').delete().eq('school_id', schoolId).eq('id', assetId);
  }
  return updated;
}

// =========================================================
// 5. Student Admissions & Enrollment Conversion
// =========================================================

export async function loadAdmissions(schoolId: string): Promise<AdmissionApplicant[]> {
  const local = readLocal<AdmissionApplicant[]>(`${ADMISSIONS_PREFIX}${schoolId}`, []);
  const client = getSupabaseClient();
  if (!client || !schoolId || schoolId === 'default-school') return local;
  try {
    const { data, error } = await client
      .from('school_admissions')
      .select('*')
      .eq('school_id', schoolId)
      .order('created_at', { ascending: false });
    if (error) {
      if (!isMissingTableError(error)) console.warn('[Admissions] load failed:', error.message);
      return local;
    }
    const mapped: AdmissionApplicant[] = (data || []).map((r: any) => ({
      id: String(r.id),
      schoolId: String(r.school_id),
      applicationNo: String(r.application_no || ''),
      academicYear: String(r.academic_year || ''),
      prefixTh: String(r.prefix_th || ''),
      firstNameTh: String(r.first_name_th || ''),
      lastNameTh: String(r.last_name_th || ''),
      nationalId: r.national_id || undefined,
      dateOfBirth: String(r.date_of_birth || ''),
      gender: (r.gender || 'other') as AdmissionApplicant['gender'],
      applyingGradeLevel: String(r.applying_grade_level || ''),
      programTrack: r.program_track || undefined,
      previousSchool: r.previous_school || undefined,
      guardianName: String(r.guardian_name || ''),
      guardianPhone: String(r.guardian_phone || ''),
      examScore: r.exam_score == null ? undefined : Number(r.exam_score),
      documentsComplete: Boolean(r.documents_complete),
      status: (r.status || 'applied') as AdmissionApplicant['status'],
      enrolledStudentId: r.enrolled_student_id || undefined,
      notes: r.notes || undefined,
      createdAt: String(r.created_at || new Date().toISOString()),
      updatedAt: String(r.updated_at || new Date().toISOString()),
    }));
    writeLocal(`${ADMISSIONS_PREFIX}${schoolId}`, mapped);
    return mapped;
  } catch {
    return local;
  }
}

export async function saveAdmissionApplicant(applicant: AdmissionApplicant): Promise<AdmissionApplicant[]> {
  const existing = readLocal<AdmissionApplicant[]>(`${ADMISSIONS_PREFIX}${applicant.schoolId}`, []);
  const updated = [applicant, ...existing.filter((a) => a.id !== applicant.id)];
  writeLocal(`${ADMISSIONS_PREFIX}${applicant.schoolId}`, updated);

  const client = getSupabaseClient();
  if (client && applicant.schoolId && applicant.schoolId !== 'default-school') {
    await client.from('school_admissions').upsert({
      id: applicant.id,
      school_id: applicant.schoolId,
      application_no: applicant.applicationNo,
      academic_year: applicant.academicYear,
      prefix_th: applicant.prefixTh,
      first_name_th: applicant.firstNameTh,
      last_name_th: applicant.lastNameTh,
      national_id: applicant.nationalId || null,
      date_of_birth: applicant.dateOfBirth || null,
      gender: applicant.gender,
      applying_grade_level: applicant.applyingGradeLevel,
      program_track: applicant.programTrack || null,
      previous_school: applicant.previousSchool || null,
      guardian_name: applicant.guardianName,
      guardian_phone: applicant.guardianPhone,
      exam_score: applicant.examScore ?? null,
      documents_complete: applicant.documentsComplete,
      status: applicant.status,
      enrolled_student_id: applicant.enrolledStudentId || null,
      notes: applicant.notes || null,
      created_at: applicant.createdAt,
      updated_at: applicant.updatedAt,
    });
  }
  return updated;
}

export function buildStudentFromAdmission(
  applicant: AdmissionApplicant,
  studentIdNumber: string,
  room: string = 'ห้อง 1'
): Student {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: `stu-adm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    schoolId: applicant.schoolId,
    studentIdNumber,
    nationalId: applicant.nationalId,
    prefixTh: applicant.prefixTh,
    firstNameTh: applicant.firstNameTh,
    lastNameTh: applicant.lastNameTh,
    firstNameEn: applicant.firstNameTh,
    lastNameEn: applicant.lastNameTh,
    gender: applicant.gender,
    dateOfBirth: applicant.dateOfBirth || '2014-01-01',
    gradeLevel: applicant.applyingGradeLevel,
    room,
    status: 'active',
    avatarUrl: '',
    gpa: 0,
    guardianName: applicant.guardianName,
    guardianRelation: 'ผู้ปกครอง',
    guardianPhone: applicant.guardianPhone,
    guardianEmail: '',
    enrolledDate: today,
    academicTrack: applicant.programTrack,
  };
}
