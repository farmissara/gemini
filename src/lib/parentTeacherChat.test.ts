import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createDefaultOfficeHours,
  evaluateTeacherOfficeHours,
  hasAppointmentTimeConflict,
} from './parentTeacherChat.ts';
import type { ParentAppointment } from '../types.ts';

describe('parentTeacherChat', () => {
  it('evaluates Bangkok office hours accurately inside vs outside active window', () => {
    const policy = createDefaultOfficeHours('sch-1', 't-1', 'ครูสมศรี');
    // 2026-12-07 is Monday. 10:00 Asia/Bangkok = 03:00 UTC
    const insideHours = new Date('2026-12-07T03:00:00.000Z');
    const evalInside = evaluateTeacherOfficeHours(policy, insideHours);
    assert.equal(evalInside.isOpenNow, true);
    assert.equal(evalInside.shouldQueue, false);

    // 20:30 Asia/Bangkok on Monday = 13:30 UTC (outside 08:00-16:30)
    const afterHours = new Date('2026-12-07T13:30:00.000Z');
    const evalAfter = evaluateTeacherOfficeHours(policy, afterHours);
    assert.equal(evalAfter.isOpenNow, false);
    assert.equal(evalAfter.shouldQueue, true);

    // Saturday 10:00 Asia/Bangkok (weekend)
    const weekend = new Date('2026-12-05T03:00:00.000Z');
    const evalWeekend = evaluateTeacherOfficeHours(policy, weekend);
    assert.equal(evalWeekend.isOpenNow, false);
    assert.equal(evalWeekend.shouldQueue, true);
  });

  it('blocks direct chat when vacationMode is enabled', () => {
    const policy = {
      ...createDefaultOfficeHours('sch-1', 't-1', 'ครูสมศรี'),
      vacationMode: true,
      allowQueueOutsideHours: false,
    };
    const mondayMorning = new Date('2026-12-07T03:00:00.000Z');
    const res = evaluateTeacherOfficeHours(policy, mondayMorning);
    assert.equal(res.isOpenNow, false);
    assert.equal(res.shouldQueue, false);
  });

  it('detects overlapping parent-teacher appointment slots accurately', () => {
    const existing: ParentAppointment[] = [
      {
        id: 'apt-1',
        schoolId: 'sch-1',
        studentId: 'stu-1',
        studentName: 'ด.ช.เอ',
        gradeRoom: 'ป.4/1',
        teacherId: 't-1',
        teacherName: 'ครูสมศรี',
        parentName: 'คุณแม่',
        appointmentDate: '2026-12-10',
        startTime: '15:00',
        endTime: '15:30',
        meetingMode: 'in_person',
        topic: 'ติดตามการเรียน',
        status: 'confirmed',
        createdAt: '',
        updatedAt: '',
      },
    ];

    const overlap = hasAppointmentTimeConflict(existing, {
      teacherId: 't-1',
      appointmentDate: '2026-12-10',
      startTime: '15:15',
      endTime: '15:45',
    });
    assert.ok(overlap);

    const adjacentOk = hasAppointmentTimeConflict(existing, {
      teacherId: 't-1',
      appointmentDate: '2026-12-10',
      startTime: '15:30',
      endTime: '16:00',
    });
    assert.equal(adjacentOk, undefined);
  });
});
