import type {
  Course,
  DayOfWeek,
  SchoolPeriodTime,
  TimetableColorTag,
  TimetablePresetColor,
  TimetableSlot,
} from '../types';

export interface SolverCourseRequirement {
  id: string;
  courseId?: string;
  courseCode: string;
  titleTh: string;
  titleEn?: string;
  classRoom: string;
  teacherName: string;
  coTeacherName?: string;
  specialRoom?: string; // e.g., 'ห้องปฏิบัติการวิทย์', 'ห้องคอมพิวเตอร์'
  periodsPerWeek: number;
  colorTag?: TimetablePresetColor;
}

export interface TimetableSolverInput {
  schoolId: string;
  academicYear: string;
  semester: string;
  days?: DayOfWeek[];
  lessonPeriods: SchoolPeriodTime[];
  requirements: SolverCourseRequirement[];
  existingSlots: TimetableSlot[];
  preserveExistingSlots?: boolean;
  maxConsecutiveTeacherPeriods?: number;
}

export interface TimetableSolverResult {
  placedSlots: TimetableSlot[];
  unplacedRequirements: Array<{
    requirement: SolverCourseRequirement;
    requestedPeriods: number;
    placedPeriods: number;
    reason: string;
  }>;
  totalRequestedPeriods: number;
  totalPlacedPeriods: number;
}

const DEFAULT_DAYS: DayOfWeek[] = ['mon', 'tue', 'wed', 'thu', 'fri'];
const DEFAULT_COLORS: TimetablePresetColor[] = [
  'blue',
  'emerald',
  'amber',
  'purple',
  'pink',
  'cyan',
  'indigo',
  'rose',
];

function normKey(value: string | undefined): string {
  return String(value || '').trim().toLowerCase();
}

function slotKey(day: DayOfWeek, period: number, entity: string): string {
  return `${day}|${period}|${normKey(entity)}`;
}

/**
 * Deterministic Constraint-Propagation Timetable Solver.
 * Prevents classroom, teacher, co-teacher, and shared special-room collisions while spreading
 * lessons evenly across days and honoring max consecutive teacher periods.
 */
export function solveWeeklyTimetable(input: TimetableSolverInput): TimetableSolverResult {
  const days = input.days && input.days.length > 0 ? input.days : DEFAULT_DAYS;
  const periodMap = new Map<number, SchoolPeriodTime>();
  for (const p of input.lessonPeriods) {
    if (!p.isBreak) periodMap.set(p.periodNumber, p);
  }
  const teachingPeriods = Array.from(periodMap.keys()).sort((a, b) => a - b);

  const maxConsecutive = Math.max(1, input.maxConsecutiveTeacherPeriods ?? 3);

  const occupiedRooms = new Set<string>();
  const occupiedTeachers = new Set<string>();
  const occupiedSpecialRooms = new Set<string>();
  const dayCourseCount = new Map<string, number>();
  const teacherDayPeriods = new Map<string, Set<number>>();

  const registerSlot = (
    slot: Pick<
      TimetableSlot,
      'dayOfWeek' | 'periodNumber' | 'classRoom' | 'teacherName' | 'coTeacherName' | 'room' | 'courseCode'
    >
  ) => {
    if (slot.classRoom) occupiedRooms.add(slotKey(slot.dayOfWeek, slot.periodNumber, slot.classRoom));
    if (slot.teacherName) {
      occupiedTeachers.add(slotKey(slot.dayOfWeek, slot.periodNumber, slot.teacherName));
      const tdKey = `${normKey(slot.teacherName)}|${slot.dayOfWeek}`;
      if (!teacherDayPeriods.has(tdKey)) teacherDayPeriods.set(tdKey, new Set());
      teacherDayPeriods.get(tdKey)!.add(slot.periodNumber);
    }
    if (slot.coTeacherName) {
      occupiedTeachers.add(slotKey(slot.dayOfWeek, slot.periodNumber, slot.coTeacherName));
      const ctdKey = `${normKey(slot.coTeacherName)}|${slot.dayOfWeek}`;
      if (!teacherDayPeriods.has(ctdKey)) teacherDayPeriods.set(ctdKey, new Set());
      teacherDayPeriods.get(ctdKey)!.add(slot.periodNumber);
    }
    if (slot.room && normKey(slot.room) !== normKey(slot.classRoom)) {
      occupiedSpecialRooms.add(slotKey(slot.dayOfWeek, slot.periodNumber, slot.room));
    }
    const dcKey = `${normKey(slot.classRoom)}|${normKey(slot.courseCode)}|${slot.dayOfWeek}`;
    dayCourseCount.set(dcKey, (dayCourseCount.get(dcKey) || 0) + 1);
  };

  if (input.preserveExistingSlots !== false) {
    for (const existing of input.existingSlots) {
      if (
        (existing.academicYear || input.academicYear) === input.academicYear &&
        (existing.semester || input.semester) === input.semester
      ) {
        registerSlot(existing);
      }
    }
  }

  const wouldExceedConsecutive = (teacherName: string, day: DayOfWeek, period: number): boolean => {
    const key = `${normKey(teacherName)}|${day}`;
    const periods = teacherDayPeriods.get(key);
    if (!periods || periods.size === 0) return false;
    let streak = 1;
    let cursor = period - 1;
    while (periods.has(cursor)) {
      streak += 1;
      cursor -= 1;
    }
    cursor = period + 1;
    while (periods.has(cursor)) {
      streak += 1;
      cursor += 1;
    }
    return streak > maxConsecutive;
  };

  const orderedReqs = [...input.requirements]
    .filter((r) => r.periodsPerWeek > 0)
    .sort((a, b) => {
      const aSpec = a.specialRoom ? 1 : 0;
      const bSpec = b.specialRoom ? 1 : 0;
      if (aSpec !== bSpec) return bSpec - aSpec;
      return b.periodsPerWeek - a.periodsPerWeek;
    });

  const placedSlots: TimetableSlot[] = [];
  const unplacedRequirements: TimetableSolverResult['unplacedRequirements'] = [];
  let totalRequestedPeriods = 0;
  let totalPlacedPeriods = 0;

  orderedReqs.forEach((req, idx) => {
    totalRequestedPeriods += req.periodsPerWeek;
    let placedForReq = 0;

    for (let unit = 0; unit < req.periodsPerWeek; unit += 1) {
      let bestCandidate: { day: DayOfWeek; period: number; score: number } | null = null;

      for (const day of days) {
        for (const period of teachingPeriods) {
          if (occupiedRooms.has(slotKey(day, period, req.classRoom))) continue;
          if (req.teacherName && occupiedTeachers.has(slotKey(day, period, req.teacherName))) continue;
          if (req.coTeacherName && occupiedTeachers.has(slotKey(day, period, req.coTeacherName))) continue;
          if (req.specialRoom && occupiedSpecialRooms.has(slotKey(day, period, req.specialRoom))) continue;
          if (req.teacherName && wouldExceedConsecutive(req.teacherName, day, period)) continue;
          if (req.coTeacherName && wouldExceedConsecutive(req.coTeacherName, day, period)) continue;

          const sameDayCourseCount =
            dayCourseCount.get(`${normKey(req.classRoom)}|${normKey(req.courseCode)}|${day}`) || 0;
          const teacherLoadToday = req.teacherName
            ? teacherDayPeriods.get(`${normKey(req.teacherName)}|${day}`)?.size || 0
            : 0;
          const score = sameDayCourseCount * 100 + teacherLoadToday * 5 + period;

          if (!bestCandidate || score < bestCandidate.score) {
            bestCandidate = { day, period, score };
          }
        }
      }

      if (!bestCandidate) continue;

      const periodInfo = periodMap.get(bestCandidate.period);
      const colorTag: TimetableColorTag = req.colorTag || DEFAULT_COLORS[idx % DEFAULT_COLORS.length];

      const slot: TimetableSlot = {
        id: `auto_${Date.now()}_${idx}_${unit}`,
        schoolId: input.schoolId,
        academicYear: input.academicYear,
        semester: input.semester,
        dayOfWeek: bestCandidate.day,
        periodNumber: bestCandidate.period,
        startTime: periodInfo?.startTime || '08:30',
        endTime: periodInfo?.endTime || '09:20',
        courseId: req.courseId,
        courseCode: req.courseCode,
        courseTitleTh: req.titleTh,
        courseTitleEn: req.titleEn || req.titleTh,
        teacherName: req.teacherName,
        coTeacherName: req.coTeacherName,
        room: req.specialRoom || req.classRoom,
        classRoom: req.classRoom,
        colorTag,
      };

      registerSlot(slot);
      placedSlots.push(slot);
      placedForReq += 1;
      totalPlacedPeriods += 1;
    }

    if (placedForReq < req.periodsPerWeek) {
      unplacedRequirements.push({
        requirement: req,
        requestedPeriods: req.periodsPerWeek,
        placedPeriods: placedForReq,
        reason: 'คาบว่างของห้อง/ครูผู้สอน/ห้องพิเศษไม่เพียงพอ หรือติดเงื่อนไขชั่วโมงสอนต่อเนื่องสูงสุด',
      });
    }
  });

  return {
    placedSlots,
    unplacedRequirements,
    totalRequestedPeriods,
    totalPlacedPeriods,
  };
}

export function deriveRequirementsFromCourses(params: {
  courses: Course[];
  targetClassRooms: string[];
}): SolverCourseRequirement[] {
  const reqs: SolverCourseRequirement[] = [];
  for (const room of params.targetClassRooms) {
    const matchedCourses = params.courses.filter((c) => {
      if (!c.room) return true;
      const targetGrade = room.split('/')[0]?.trim() || room;
      return normKey(c.room) === normKey(room) || normKey(c.room) === normKey(targetGrade) || c.room === 'all';
    });
    const listToUse = matchedCourses.length > 0 ? matchedCourses : params.courses;
    for (const course of listToUse) {
      const weekly = course.weeklyHours || Math.max(1, Math.round((course.credits || 1) * 2));
      reqs.push({
        id: `req_${room}_${course.id}`,
        courseId: course.id,
        courseCode: course.code,
        titleTh: course.titleTh,
        titleEn: course.titleEn,
        classRoom: room,
        teacherName: course.teacherName || '',
        periodsPerWeek: Math.min(8, Math.max(1, weekly)),
      });
    }
  }
  return reqs;
}
