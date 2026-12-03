import assert from 'node:assert/strict';
import test from 'node:test';
import { getMobileTabForNavTab } from './mobileNavigation.ts';

test('routes mobile-supported modules without leaving the mobile shell', () => {
  assert.equal(getMobileTabForNavTab('mobile_checkin', 'teacher'), 'checkin');
  assert.equal(getMobileTabForNavTab('timetable', 'teacher'), 'timetable');
});

test('selects role-specific mobile routes and leaves unsupported modules to the desktop fallback', () => {
  assert.equal(getMobileTabForNavTab('gradebook', 'teacher'), 'gradebook');
  assert.equal(getMobileTabForNavTab('gradebook', 'student'), 'student_grades');
  assert.equal(getMobileTabForNavTab('super_admin_console', 'super_admin'), 'super_schools');
  assert.equal(getMobileTabForNavTab('super_admin_console', 'admin'), null);
  assert.equal(getMobileTabForNavTab('realtime_daily', 'teacher'), 'school_monitor');
  assert.equal(getMobileTabForNavTab('realtime_daily', 'admin'), 'school_monitor');
  assert.equal(getMobileTabForNavTab('realtime_daily', 'student'), null);
  assert.equal(getMobileTabForNavTab('system_settings', 'admin'), null);
  assert.equal(getMobileTabForNavTab('courses', 'teacher'), null);
  assert.equal(getMobileTabForNavTab('students', 'admin'), null);
  assert.equal(getMobileTabForNavTab('gradebook', 'parent'), 'student_grades');
  assert.equal(getMobileTabForNavTab('games', 'parent'), null);
  assert.equal(getMobileTabForNavTab('career_quest', 'parent'), null);
  assert.equal(getMobileTabForNavTab('behavior_sdq', 'parent'), null);
  assert.equal(getMobileTabForNavTab('infirmary', 'parent'), null);
  assert.equal(getMobileTabForNavTab('mobile_checkin', 'parent'), 'attendance_history');
});
