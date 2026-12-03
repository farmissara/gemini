export interface OptimisticConflictCheckInput {
  expectedUpdatedAt?: string | null;
  remoteUpdatedAt?: string | null;
  expectedHash?: string | null;
  remoteHash?: string | null;
}

export interface OptimisticConflictResult {
  conflict: boolean;
  reason?: 'stale_timestamp' | 'checksum_mismatch';
}

function stableSortValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stableSortValue);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      const val = (value as Record<string, unknown>)[key];
      if (val !== undefined) out[key] = stableSortValue(val);
    }
    return out;
  }
  return value;
}

export function computeRecordVersion(record: unknown): string {
  const serialized = JSON.stringify(stableSortValue(record));
  let hash = 0x811c9dc5;
  for (let i = 0; i < serialized.length; i += 1) {
    hash ^= serialized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `v1-${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

export function detectOptimisticConflict(input: OptimisticConflictCheckInput): OptimisticConflictResult {
  if (input.expectedUpdatedAt && input.remoteUpdatedAt) {
    const expectedMs = Date.parse(input.expectedUpdatedAt);
    const remoteMs = Date.parse(input.remoteUpdatedAt);
    if (!Number.isNaN(expectedMs) && !Number.isNaN(remoteMs) && remoteMs > expectedMs) {
      return { conflict: true, reason: 'stale_timestamp' };
    }
  }
  if (input.expectedHash && input.remoteHash && input.expectedHash !== input.remoteHash) {
    return { conflict: true, reason: 'checksum_mismatch' };
  }
  return { conflict: false };
}

export function captureRecordVersionMap<T extends { id: string }>(rows: T[]): Record<string, string> {
  const versions: Record<string, string> = {};
  for (const row of rows) {
    versions[row.id] = computeRecordVersion(row);
  }
  return versions;
}
