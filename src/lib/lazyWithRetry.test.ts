import assert from 'node:assert/strict';
import test from 'node:test';
import { isChunkLoadError, requireLazyNamedExport } from './lazyWithRetry';

test('missing lazy named exports are treated as recoverable chunk load errors', () => {
  type AttendanceModule = {
    MobileAttendanceView?: () => null;
  };

  assert.throws(
    () => requireLazyNamedExport<AttendanceModule, 'MobileAttendanceView'>(
      undefined,
      'MobileAttendanceView',
    ),
    (error: unknown) => isChunkLoadError(error),
  );
});
