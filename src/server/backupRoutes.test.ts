import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatBackupSchemaError,
  getBackupDrillTargetError,
  getSupabaseProjectRef,
  isScheduledBackupDue,
  validateBackupScheduleInput,
} from './backupRoutes.ts';

test('only allows restore drills on a different explicitly marked staging project', () => {
  assert.equal(getBackupDrillTargetError('production', 'source-ref', 'target-ref')?.includes('staging'), true);
  assert.equal(getBackupDrillTargetError('staging', null, 'target-ref')?.includes('รหัสโปรเจกต์ต้นทาง'), true);
  assert.equal(getBackupDrillTargetError('staging', 'same-ref', 'SAME-REF')?.includes('โปรเจกต์เดียวกัน'), true);
  assert.equal(getBackupDrillTargetError('staging', 'source-ref', 'target-ref'), null);
});

test('extracts the Supabase project reference from its URL', () => {
  assert.equal(getSupabaseProjectRef('https://school-project.supabase.co'), 'school-project');
});

test('formats missing campus backup tables with the migration needed to restore schema readiness', () => {
  const message = formatBackupSchemaError('school_campus_records', {
    code: 'PGRST205',
    message: "Could not find the table 'public.school_campus_records' in the schema cache",
  });

  assert.ok(message.includes('school_campus_records'));
  assert.ok(message.includes('20261129000001_campus_moe_persistence.sql'));
  assert.ok(message.includes('SQL Editor'));
  assert.ok(message.includes('คัดลอก SQL ทั้งหมด'));
});

test('formats other missing backup tables as a migration prerequisite', () => {
  const message = formatBackupSchemaError('school_questions', {
    code: 'PGRST205',
    message: "Could not find the table 'public.school_questions' in the schema cache",
  });

  assert.ok(message.includes('school_questions'));
  assert.ok(message.includes('ไฟล์ migration'));
  assert.ok(message.includes('SQL Editor'));
});

test('preserves the original error for failures that are not missing-table errors', () => {
  assert.equal(
    formatBackupSchemaError('school_campus_records', {
      code: '42501',
      message: 'permission denied',
    }),
    'school_campus_records: permission denied'
  );
});

test('validateBackupScheduleInput validates bounds and normalizes valid policies', () => {
  const normalized = validateBackupScheduleInput({
    enabled: true,
    frequency: 'weekly',
    dayOfWeek: 5,
    runHourUtc: 19,
    retentionCount: 20,
    includeStorage: false,
  });
  assert.deepEqual(normalized, {
    enabled: true,
    frequency: 'weekly',
    dayOfWeek: 5,
    runHourUtc: 19,
    retentionCount: 20,
    includeStorage: false,
  });

  assert.throws(() => validateBackupScheduleInput({ dayOfWeek: 7 }), /วันในสัปดาห์/);
  assert.throws(() => validateBackupScheduleInput({ runHourUtc: 24 }), /ชั่วโมงสำรองอัตโนมัติ/);
  assert.throws(() => validateBackupScheduleInput({ retentionCount: 0 }), /จำนวนรอบการเก็บ/);
});

test('isScheduledBackupDue enforces enabled flag, UTC schedule hour, weekly day, and deduplication', () => {
  const wedAt20Utc = new Date('2026-12-02T20:15:00Z'); // Wednesday (UTC day 3)
  assert.equal(
    isScheduledBackupDue({ enabled: false, frequency: 'daily', dayOfWeek: 3, runHourUtc: 19 }, wedAt20Utc),
    false
  );
  assert.equal(
    isScheduledBackupDue({ enabled: true, frequency: 'daily', dayOfWeek: 3, runHourUtc: 21 }, wedAt20Utc),
    false
  );
  assert.equal(
    isScheduledBackupDue({ enabled: true, frequency: 'daily', dayOfWeek: 3, runHourUtc: 19 }, wedAt20Utc),
    true
  );
  // Already ran today after runHourUtc -> not due again
  assert.equal(
    isScheduledBackupDue(
      {
        enabled: true,
        frequency: 'daily',
        dayOfWeek: 3,
        runHourUtc: 19,
        lastRunAt: '2026-12-02T19:05:00Z',
      },
      wedAt20Utc
    ),
    false
  );
  // Weekly: wrong day -> false; matching day after cooldown -> true
  assert.equal(
    isScheduledBackupDue({ enabled: true, frequency: 'weekly', dayOfWeek: 0, runHourUtc: 19 }, wedAt20Utc),
    false
  );
  assert.equal(
    isScheduledBackupDue(
      {
        enabled: true,
        frequency: 'weekly',
        dayOfWeek: 3,
        runHourUtc: 19,
        lastRunAt: '2026-11-25T19:10:00Z',
      },
      wedAt20Utc
    ),
    true
  );
});
