import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { solveWeeklyTimetable } from './timetableAutoSolver.ts';
import type { SchoolPeriodTime, TimetableSlot } from '../types.ts';

const LESSON_PERIODS: SchoolPeriodTime[] = [
  { periodNumber: 1, startTime: '08:30', endTime: '09:20', isBreak: false },
  { periodNumber: 2, startTime: '09:20', endTime: '10:10', isBreak: false },
  { periodNumber: 3, startTime: '10:10', endTime: '10:30', isBreak: true },
  { periodNumber: 4, startTime: '10:30', endTime: '11:20', isBreak: false },
  { periodNumber: 5, startTime: '11:20', endTime: '12:10', isBreak: false },
];

describe('timetableAutoSolver', () => {
  it('places courses without classroom, teacher, or special-room conflicts and skips break periods', () => {
    const existing: TimetableSlot[] = [
      {
        id: 'locked-1',
        schoolId: 'sch-1',
        academicYear: '2569',
        semester: '1',
        dayOfWeek: 'mon',
        periodNumber: 1,
        startTime: '08:30',
        endTime: '09:20',
        courseCode: 'TH101',
        courseTitleTh: 'ภาษาไทย',
        courseTitleEn: 'Thai',
        teacherName: 'ครูกิตติ',
        room: 'ป.4/1',
        classRoom: 'ป.4/1',
        colorTag: 'blue',
      },
    ];

    const result = solveWeeklyTimetable({
      schoolId: 'sch-1',
      academicYear: '2569',
      semester: '1',
      lessonPeriods: LESSON_PERIODS,
      existingSlots: existing,
      preserveExistingSlots: true,
      maxConsecutiveTeacherPeriods: 2,
      requirements: [
        {
          id: 'r1',
          courseCode: 'MA101',
          titleTh: 'คณิตศาสตร์',
          classRoom: 'ป.4/1',
          teacherName: 'ครูกิตติ',
          periodsPerWeek: 4,
        },
        {
          id: 'r2',
          courseCode: 'MA102',
          titleTh: 'คณิตศาสตร์',
          classRoom: 'ป.4/2',
          teacherName: 'ครูกิตติ',
          periodsPerWeek: 4,
        },
        {
          id: 'r3',
          courseCode: 'SC101',
          titleTh: 'วิทยาศาสตร์ Lab',
          classRoom: 'ป.4/1',
          teacherName: 'ครูวิไล',
          specialRoom: 'ห้องทดลองวิทย์',
          periodsPerWeek: 2,
        },
        {
          id: 'r4',
          courseCode: 'SC102',
          titleTh: 'วิทยาศาสตร์ Lab',
          classRoom: 'ป.4/2',
          teacherName: 'ครูมานะ',
          specialRoom: 'ห้องทดลองวิทย์',
          periodsPerWeek: 2,
        },
      ],
    });

    assert.equal(result.totalPlacedPeriods, 12);
    assert.equal(result.unplacedRequirements.length, 0);

    const allSlots = [...existing, ...result.placedSlots];

    // Assert zero break period placements
    assert.ok(allSlots.every((s) => s.periodNumber !== 3));

    // Assert zero classroom collisions
    const roomKeys = allSlots.map((s) => `${s.dayOfWeek}|${s.periodNumber}|${s.classRoom}`);
    assert.equal(new Set(roomKeys).size, roomKeys.length);

    // Assert zero teacher collisions
    const teacherKeys = allSlots.map((s) => `${s.dayOfWeek}|${s.periodNumber}|${s.teacherName}`);
    assert.equal(new Set(teacherKeys).size, teacherKeys.length);

    // Assert zero special-room collisions
    const labSlots = allSlots.filter((s) => s.room === 'ห้องทดลองวิทย์');
    const labKeys = labSlots.map((s) => `${s.dayOfWeek}|${s.periodNumber}`);
    assert.equal(new Set(labKeys).size, labKeys.length);
  });

  it('reports unplaced periods honestly when overconstrained', () => {
    const result = solveWeeklyTimetable({
      schoolId: 'sch-1',
      academicYear: '2569',
      semester: '1',
      days: ['mon'],
      lessonPeriods: LESSON_PERIODS,
      existingSlots: [],
      requirements: [
        {
          id: 'over-1',
          courseCode: 'EN101',
          titleTh: 'ภาษาอังกฤษ',
          classRoom: 'ป.5/1',
          teacherName: 'ครูแอน',
          periodsPerWeek: 6,
        },
      ],
      maxConsecutiveTeacherPeriods: 4,
    });

    assert.equal(result.totalPlacedPeriods, 4);
    assert.equal(result.unplacedRequirements.length, 1);
    assert.equal(result.unplacedRequirements[0].placedPeriods, 4);
    assert.equal(result.unplacedRequirements[0].requestedPeriods, 6);
  });
});
