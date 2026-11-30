import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatAttendanceSyncErrorMessage,
  isNetworkAttendanceSyncError,
  isNonRetryableAttendanceSyncError,
} from './attendanceSyncError';

test('isNonRetryableAttendanceSyncError identifies RLS and FK constraint errors', () => {
  assert.equal(
    isNonRetryableAttendanceSyncError(
      new Error('Attendance sync failed: new row violates row-level security policy for table "attendance"'),
    ),
    true,
  );
  assert.equal(
    isNonRetryableAttendanceSyncError({ code: '42501', message: 'permission denied' }),
    true,
  );
  assert.equal(
    isNonRetryableAttendanceSyncError({
      code: '23503',
      message: 'insert or update on table "attendance" violates foreign key constraint "attendance_student_id_fkey"',
    }),
    true,
  );
  assert.equal(
    isNonRetryableAttendanceSyncError(new Error('Failed to fetch')),
    false,
  );
});

test('isNetworkAttendanceSyncError distinguishes network failures from policy/constraint rejections', () => {
  assert.equal(isNetworkAttendanceSyncError(new Error('Failed to fetch'), true), true);
  assert.equal(isNetworkAttendanceSyncError(new Error('anything'), false), true);
  assert.equal(
    isNetworkAttendanceSyncError(
      new Error('Attendance sync failed: new row violates row-level security policy for table "attendance"'),
      true,
    ),
    false,
  );
  assert.equal(
    isNetworkAttendanceSyncError({ code: '23503', message: 'violates foreign key constraint' }, true),
    false,
  );
});

test('formatAttendanceSyncErrorMessage preserves base error and adds actionable migration hint', () => {
  const formatted = formatAttendanceSyncErrorMessage(
    new Error('Attendance sync failed: new row violates row-level security policy for table "attendance"'),
  );
  assert.ok(formatted.startsWith('Attendance sync failed: new row violates row-level security policy'));
  assert.ok(formatted.includes('SQL Migration Patch'));

  const generic = formatAttendanceSyncErrorMessage(new Error('Timeout waiting for response'));
  assert.equal(generic, 'Timeout waiting for response');
});
