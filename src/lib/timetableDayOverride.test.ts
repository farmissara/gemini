import assert from 'node:assert/strict';
import test from 'node:test';
import type { TimetableDayOverride, TimetableSlot } from '../types';
import { getTimetableDayKeyForDate, getTimetableSlotsForDate } from './timetableDayOverride';

const makeSlot = (id: string, dayOfWeek: TimetableSlot['dayOfWeek']): TimetableSlot => ({
  id,
  schoolId: 'school-1',
  academicYear: '2569',
  semester: '2',
  courseId: `course-${id}`,
  courseCode: `CODE-${id}`,
  courseTitleTh: 'วิชา',
  courseTitleEn: 'Subject',
  classRoom: 'ม.1/1',
  teacherName: 'ครู',
  dayOfWeek,
  periodNumber: 1,
  startTime: '08:30',
  endTime: '09:20',
  room: 'ห้องเรียน',
  colorTag: 'sky',
});

const makeOverride = (overrides: Partial<TimetableDayOverride> = {}): TimetableDayOverride => ({
  id: 'override-1',
  schoolId: 'school-1',
  date: '2026-12-12',
  isClosed: false,
  substituteForWeekday: 'wed',
  effectiveSlotIds: ['wed-slot-1'],
  reason: 'เปิดสอนชดเชย',
  createdBy: null,
  approvedAt: null,
  updatedAt: '2026-12-10T00:00:00.000Z',
  ...overrides,
});

test('a weekend make-up date uses only the selected substitute weekday slots', () => {
  const slots = [
    makeSlot('wed-slot-1', 'wed'),
    makeSlot('wed-slot-2', 'wed'),
  ];
  const override = makeOverride();

  assert.equal(getTimetableDayKeyForDate(override.date, override), 'wed');
  assert.deepEqual(
    getTimetableSlotsForDate(slots, override.date, override).map((slot) => slot.id),
    ['wed-slot-1'],
  );
});

test('a closed override suppresses the regular weekday schedule', () => {
  const date = '2026-12-10';

  assert.equal(
    getTimetableDayKeyForDate(date, makeOverride({ date, isClosed: true })),
    null,
  );
  assert.deepEqual(
    getTimetableSlotsForDate([makeSlot('thu-slot', 'thu')], date, makeOverride({ date, isClosed: true })),
    [],
  );
});

test('without an applicable override, the date uses its regular weekday schedule', () => {
  const slots = [makeSlot('thu-slot', 'thu'), makeSlot('wed-slot', 'wed')];

  assert.deepEqual(
    getTimetableSlotsForDate(slots, '2026-12-10', makeOverride()).map((slot) => slot.id),
    ['thu-slot'],
  );
});
