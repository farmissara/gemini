import type { AttendanceRecord, GradeRecord, Student } from '../../types';
import { fetchWithCache, invalidateQueryPrefix } from '../../lib/queryCache';
import { getSupabaseClient, isMissingTableError } from './client';
import { mapAttendanceDbRow, type AttendanceDbRow } from './mappers';
import { normalizeTimetableRoomKey } from '../../lib/timetableRoomMatch';

export interface PaginatedResult<T> {
  rows: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  fromServer: boolean;
}

export function escapePostgrestLike(input: string): string {
  return input
    .trim()
    .slice(0, 100)
    .replace(/\\/g, '\\\\')
    .replace(/%/g, '\\%')
    .replace(/_/g, '\\_')
    .replace(/[,()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function paginateLocalRows<T>(
  allRows: T[],
  page: number,
  pageSize: number,
): PaginatedResult<T> {
  const safePageSize = Math.max(1, Math.min(200, Math.trunc(pageSize) || 25));
  const total = allRows.length;
  const totalPages = Math.max(1, Math.ceil(total / safePageSize));
  const safePage = Math.max(1, Math.min(totalPages, Math.trunc(page) || 1));
  const start = (safePage - 1) * safePageSize;
  return {
    rows: allRows.slice(start, start + safePageSize),
    total,
    page: safePage,
    pageSize: safePageSize,
    totalPages,
    fromServer: false,
  };
}

export interface StudentQueryParams {
  schoolId: string;
  search?: string;
  gradeLevel?: string;
  room?: string;
  status?: string;
  page?: number;
  pageSize?: number;
  forceRefresh?: boolean;
}

export async function queryStudentsPaginated(
  params: StudentQueryParams,
): Promise<PaginatedResult<Student>> {
  const client = getSupabaseClient();
  const safePageSize = Math.max(1, Math.min(200, Math.trunc(params.pageSize || 30)));
  const safePage = Math.max(1, Math.trunc(params.page || 1));

  if (!client || !params.schoolId) {
    return {
      rows: [],
      total: 0,
      page: safePage,
      pageSize: safePageSize,
      totalPages: 1,
      fromServer: false,
    };
  }

  const cacheKey = `students:${params.schoolId}:p${safePage}:s${safePageSize}:q=${params.search || ''}:g=${params.gradeLevel || ''}:r=${params.room || ''}:st=${params.status || ''}`;
  return fetchWithCache(
    cacheKey,
    async () => {
      const from = (safePage - 1) * safePageSize;
      const to = from + safePageSize - 1;
      let query = client
        .from('students')
        .select('*', { count: 'exact' })
        .eq('school_id', params.schoolId);

      if (params.gradeLevel && params.gradeLevel !== 'ALL') {
        query = query.eq('grade_level', params.gradeLevel);
      }
      if (params.room && params.room !== 'ALL') {
        const roomKey = normalizeTimetableRoomKey(params.room);
        const roomSuffix = roomKey.includes('/') ? roomKey.split('/').slice(1).join('/') : roomKey;
        if (roomSuffix !== roomKey) {
          query = query.or(`room.eq.${roomKey},room.eq.${roomSuffix}`);
        } else {
          query = query.eq('room', roomKey);
        }
      }
      if (params.status && params.status !== 'ALL') {
        query = query.eq('status', params.status);
      }

      const escapedSearch = params.search ? escapePostgrestLike(params.search) : '';
      if (escapedSearch) {
        query = query.or(
          `student_id_number.ilike.%${escapedSearch}%,first_name_th.ilike.%${escapedSearch}%,last_name_th.ilike.%${escapedSearch}%,first_name_en.ilike.%${escapedSearch}%,last_name_en.ilike.%${escapedSearch}%`,
        );
      }

      const { data, count, error } = await query
        .order('grade_level', { ascending: true })
        .order('room', { ascending: true })
        .order('student_id_number', { ascending: true })
        .range(from, to);

      if (error) {
        throw new Error(`Students paginated query failed: ${error.message}`);
      }

      const rows: Student[] = (data || []).map((s: Record<string, unknown>) => ({
        id: String(s.id),
        schoolId: String(s.school_id),
        studentIdNumber: String(s.student_id_number || ''),
        nationalId: s.national_id ? String(s.national_id) : undefined,
        firstNameEn: String(s.first_name_en || ''),
        lastNameEn: String(s.last_name_en || ''),
        firstNameTh: String(s.first_name_th || ''),
        lastNameTh: String(s.last_name_th || ''),
        gender: (s.gender || 'other') as Student['gender'],
        dateOfBirth: String(s.date_of_birth || ''),
        gradeLevel: String(s.grade_level || ''),
        room: String(s.room || ''),
        status: (s.status || 'active') as Student['status'],
        avatarUrl: String(s.avatar_url || ''),
        gpa: Number(s.gpa) || 0,
        guardianName: String(s.guardian_name || ''),
        guardianRelation: String(s.guardian_relation || ''),
        guardianPhone: String(s.guardian_phone || ''),
        guardianEmail: String(s.guardian_email || ''),
        enrolledDate: String(s.enrolled_date || ''),
      }));

      const total = typeof count === 'number' ? count : rows.length;
      return {
        rows,
        total,
        page: safePage,
        pageSize: safePageSize,
        totalPages: Math.max(1, Math.ceil(total / safePageSize)),
        fromServer: true,
      };
    },
    { ttlMs: 15_000, staleWhileRevalidateMs: 30_000, forceRefresh: params.forceRefresh },
  );
}

export interface SchoolSummaryMetrics {
  schoolId: string;
  totalStudents: number;
  activeStudents: number;
  totalTeachers: number;
  totalCourses: number;
  totalGrades: number;
  todayDate: string;
  todayCheckInCount: number;
  todayPresentCount: number;
  todayLateCount: number;
  todayAbsentCount: number;
  computedAt: string;
}

export async function fetchSchoolSummaryMetrics(params: {
  schoolId: string;
  academicYear?: string;
  semester?: string;
  todayDate: string;
  forceRefresh?: boolean;
}): Promise<SchoolSummaryMetrics> {
  const client = getSupabaseClient();
  const empty: SchoolSummaryMetrics = {
    schoolId: params.schoolId,
    totalStudents: 0,
    activeStudents: 0,
    totalTeachers: 0,
    totalCourses: 0,
    totalGrades: 0,
    todayDate: params.todayDate,
    todayCheckInCount: 0,
    todayPresentCount: 0,
    todayLateCount: 0,
    todayAbsentCount: 0,
    computedAt: new Date().toISOString(),
  };
  if (!client || !params.schoolId) return empty;

  const cacheKey = `summary:${params.schoolId}:y=${params.academicYear || ''}:sem=${params.semester || ''}:d=${params.todayDate}`;
  return fetchWithCache(
    cacheKey,
    async () => {
      let coursesQuery = client
        .from('courses')
        .select('id', { count: 'exact', head: true })
        .eq('school_id', params.schoolId);
      if (params.academicYear) coursesQuery = coursesQuery.eq('academic_year', params.academicYear);
      if (params.semester) coursesQuery = coursesQuery.eq('semester', params.semester);

      let gradesQuery = client
        .from('grades')
        .select('id', { count: 'exact', head: true })
        .eq('school_id', params.schoolId);
      if (params.academicYear) gradesQuery = gradesQuery.eq('academic_year', params.academicYear);
      if (params.semester) gradesQuery = gradesQuery.eq('semester', params.semester);

      const [
        totalStudentsRes,
        activeStudentsRes,
        teachersRes,
        coursesRes,
        gradesRes,
        todayAllRes,
        todayPresentRes,
        todayLateRes,
        todayAbsentRes,
      ] = await Promise.all([
        client.from('students').select('id', { count: 'exact', head: true }).eq('school_id', params.schoolId),
        client
          .from('students')
          .select('id', { count: 'exact', head: true })
          .eq('school_id', params.schoolId)
          .eq('status', 'active'),
        client.from('teachers').select('id', { count: 'exact', head: true }).eq('school_id', params.schoolId),
        coursesQuery,
        gradesQuery,
        client
          .from('attendance')
          .select('id', { count: 'exact', head: true })
          .eq('school_id', params.schoolId)
          .eq('date', params.todayDate)
          .neq('record_type', 'check_out'),
        client
          .from('attendance')
          .select('id', { count: 'exact', head: true })
          .eq('school_id', params.schoolId)
          .eq('date', params.todayDate)
          .neq('record_type', 'check_out')
          .eq('status', 'present'),
        client
          .from('attendance')
          .select('id', { count: 'exact', head: true })
          .eq('school_id', params.schoolId)
          .eq('date', params.todayDate)
          .neq('record_type', 'check_out')
          .eq('status', 'late'),
        client
          .from('attendance')
          .select('id', { count: 'exact', head: true })
          .eq('school_id', params.schoolId)
          .eq('date', params.todayDate)
          .neq('record_type', 'check_out')
          .eq('status', 'absent'),
      ]);

      return {
        schoolId: params.schoolId,
        totalStudents: totalStudentsRes.count ?? 0,
        activeStudents: activeStudentsRes.count ?? 0,
        totalTeachers: teachersRes.count ?? 0,
        totalCourses: coursesRes.count ?? 0,
        totalGrades: gradesRes.count ?? 0,
        todayDate: params.todayDate,
        todayCheckInCount: todayAllRes.count ?? 0,
        todayPresentCount: todayPresentRes.count ?? 0,
        todayLateCount: todayLateRes.count ?? 0,
        todayAbsentCount: todayAbsentRes.count ?? 0,
        computedAt: new Date().toISOString(),
      };
    },
    { ttlMs: 20_000, staleWhileRevalidateMs: 40_000, forceRefresh: params.forceRefresh },
  );
}

export async function queryAttendancePaginated(params: {
  schoolId: string;
  startDate?: string;
  endDate?: string;
  status?: string;
  recordType?: string;
  studentId?: string;
  page?: number;
  pageSize?: number;
  forceRefresh?: boolean;
}): Promise<PaginatedResult<AttendanceRecord>> {
  const client = getSupabaseClient();
  const safePageSize = Math.max(1, Math.min(200, Math.trunc(params.pageSize || 50)));
  const safePage = Math.max(1, Math.trunc(params.page || 1));
  if (!client || !params.schoolId) {
    return { rows: [], total: 0, page: safePage, pageSize: safePageSize, totalPages: 1, fromServer: false };
  }

  const cacheKey = `attendance:${params.schoolId}:p${safePage}:s${safePageSize}:from=${params.startDate || ''}:to=${params.endDate || ''}:st=${params.status || ''}:rt=${params.recordType || ''}:sid=${params.studentId || ''}`;
  return fetchWithCache(
    cacheKey,
    async () => {
      const from = (safePage - 1) * safePageSize;
      const to = from + safePageSize - 1;
      let query = client
        .from('attendance')
        .select('id, school_id, student_id, user_name, record_type, date, time, status, checkin_method, photo_url, remarks', {
          count: 'exact',
        })
        .eq('school_id', params.schoolId);

      if (params.startDate) query = query.gte('date', params.startDate);
      if (params.endDate) query = query.lte('date', params.endDate);
      if (params.status && params.status !== 'ALL') query = query.eq('status', params.status);
      if (params.recordType && params.recordType !== 'ALL') query = query.eq('record_type', params.recordType);
      if (params.studentId) query = query.eq('student_id', params.studentId);

      const { data, count, error } = await query
        .order('date', { ascending: false })
        .order('time', { ascending: false })
        .range(from, to);

      if (error && !isMissingTableError(error)) {
        throw new Error(`Attendance paginated query failed: ${error.message}`);
      }

      const rows = ((data || []) as AttendanceDbRow[]).map(mapAttendanceDbRow);
      const total = typeof count === 'number' ? count : rows.length;
      return {
        rows,
        total,
        page: safePage,
        pageSize: safePageSize,
        totalPages: Math.max(1, Math.ceil(total / safePageSize)),
        fromServer: true,
      };
    },
    { ttlMs: 10_000, staleWhileRevalidateMs: 20_000, forceRefresh: params.forceRefresh },
  );
}

export async function queryGradesPaginated(params: {
  schoolId: string;
  courseId?: string;
  academicYear?: string;
  semester?: string;
  studentId?: string;
  page?: number;
  pageSize?: number;
  forceRefresh?: boolean;
}): Promise<PaginatedResult<GradeRecord>> {
  const client = getSupabaseClient();
  const safePageSize = Math.max(1, Math.min(200, Math.trunc(params.pageSize || 50)));
  const safePage = Math.max(1, Math.trunc(params.page || 1));
  if (!client || !params.schoolId) {
    return { rows: [], total: 0, page: safePage, pageSize: safePageSize, totalPages: 1, fromServer: false };
  }

  const cacheKey = `grades:${params.schoolId}:p${safePage}:s${safePageSize}:c=${params.courseId || ''}:y=${params.academicYear || ''}:sem=${params.semester || ''}:sid=${params.studentId || ''}`;
  return fetchWithCache(
    cacheKey,
    async () => {
      const from = (safePage - 1) * safePageSize;
      const to = from + safePageSize - 1;
      let query = client
        .from('grades')
        .select('*', { count: 'exact' })
        .eq('school_id', params.schoolId);

      if (params.courseId) query = query.eq('course_id', params.courseId);
      if (params.academicYear) query = query.eq('academic_year', params.academicYear);
      if (params.semester) query = query.eq('semester', params.semester);
      if (params.studentId) query = query.eq('student_id', params.studentId);

      const { data, count, error } = await query
        .order('academic_year', { ascending: false })
        .order('semester', { ascending: false })
        .range(from, to);

      if (error && !isMissingTableError(error)) {
        throw new Error(`Grades paginated query failed: ${error.message}`);
      }

      const rows: GradeRecord[] = (data || []).map((g: Record<string, unknown>) => ({
        id: String(g.id),
        schoolId: String(g.school_id),
        studentId: String(g.student_id),
        courseId: String(g.course_id),
        academicYear: String(g.academic_year || ''),
        semester: String(g.semester || ''),
        midtermScore: Number(g.midterm_score) || 0,
        finalScore: Number(g.final_score) || 0,
        assignmentScore: Number(g.assignment_score) || 0,
        quizScore: Number(g.quiz_score) || 0,
        totalScore: Number(g.total_score) || 0,
        letterGrade: String(g.letter_grade || ''),
        gradePoint: Number(g.grade_point) || 0,
      }));

      const total = typeof count === 'number' ? count : rows.length;
      return {
        rows,
        total,
        page: safePage,
        pageSize: safePageSize,
        totalPages: Math.max(1, Math.ceil(total / safePageSize)),
        fromServer: true,
      };
    },
    { ttlMs: 15_000, staleWhileRevalidateMs: 30_000, forceRefresh: params.forceRefresh },
  );
}

export function invalidateSchoolQueryCaches(schoolId: string): void {
  invalidateQueryPrefix(`summary:${schoolId}:`);
  invalidateQueryPrefix(`students:${schoolId}:`);
  invalidateQueryPrefix(`attendance:${schoolId}:`);
  invalidateQueryPrefix(`grades:${schoolId}:`);
}
