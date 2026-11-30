type ErrorLike = {
  code?: unknown;
  status?: unknown;
  message?: unknown;
};

function extractErrorDetails(error: unknown): { code: string; status: string; message: string } {
  if (typeof error === 'string') {
    return { code: '', status: '', message: error };
  }
  if (error && typeof error === 'object') {
    const err = error as ErrorLike;
    const cause = (error as { cause?: unknown }).cause;
    const causeMsg = cause ? extractErrorDetails(cause).message : '';
    const rawMsg = typeof err.message === 'string' ? err.message : String(error);
    return {
      code: typeof err.code === 'string' ? err.code : '',
      status: err.status !== undefined && err.status !== null ? String(err.status) : '',
      message: causeMsg && !rawMsg.includes(causeMsg) ? `${rawMsg} (${causeMsg})` : rawMsg,
    };
  }
  return { code: '', status: '', message: String(error || '') };
}

export function isNonRetryableAttendanceSyncError(error: unknown): boolean {
  const { code, status, message } = extractErrorDetails(error);
  const normalizedCode = code.trim().toUpperCase();
  if (['42501', '23503', '23514', '23502', '22P02', 'PGRST301'].includes(normalizedCode)) {
    return true;
  }
  if (status === '401' || status === '403') {
    return true;
  }
  return /row-level security|permission denied|insufficient privilege|violates foreign key constraint|violates check constraint|violates not-null constraint|attendance target .* does not (exist|belong)|อัปเดตโครงสร้างฐานข้อมูล|sql migration patch/i.test(
    message,
  );
}

export function isNetworkAttendanceSyncError(error: unknown, isOnline = true): boolean {
  if (!isOnline) return true;
  if (isNonRetryableAttendanceSyncError(error)) return false;
  const { message } = extractErrorDetails(error);
  return /failed to fetch|networkerror|network request failed|load failed|err_internet_disconnected|internet connection appears to be offline|fetch failed|timed out|timeout/i.test(
    message,
  );
}

export function formatAttendanceSyncErrorMessage(error: unknown): string {
  const { code, message } = extractErrorDetails(error);
  const rawMessage = message || 'ไม่สามารถบันทึกข้อมูลการเช็คชื่อลงฐานข้อมูลได้';
  const normalizedCode = code.trim().toUpperCase();

  if (
    normalizedCode === '42501' ||
    normalizedCode === '23503' ||
    /row-level security|violates foreign key constraint|attendance target .* does not (exist|belong)/i.test(
      rawMessage,
    )
  ) {
    const base = rawMessage.startsWith('Attendance sync failed:')
      ? rawMessage
      : `Attendance sync failed: ${rawMessage}`;
    if (base.includes('SQL Migration Patch')) return base;
    return `${base} (กรุณาให้ผู้ดูแลระบบรันอัปเดตโครงสร้างฐานข้อมูล SQL Migration Patch เวอร์ชันล่าสุดใน Supabase SQL Editor)`;
  }

  return rawMessage;
}
