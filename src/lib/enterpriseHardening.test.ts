import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clearQueryCache,
  fetchWithCache,
  getQueryCacheSize,
  invalidateQueryPrefix,
} from './queryCache.ts';
import { computeRecordVersion, detectOptimisticConflict } from './optimisticSync.ts';
import { buildOfflineIdempotencyKey } from './offlineSync.ts';
import {
  decryptJsonWithAesGcm,
  encryptJsonWithAesGcm,
  generateAesGcmKeyBytes,
  isWebCryptoAesGcmAvailable,
} from './offlineSchoolCache.ts';
import { escapePostgrestLike, paginateLocalRows } from '../services/supabase/paginatedQueries.ts';
import {
  reportClientError,
  resetTelemetryDedupeForTests,
  sanitizeTelemetryText,
} from './clientTelemetry.ts';

test('queryCache caches responses, deduplicates concurrent flights, and invalidates prefixes', async () => {
  clearQueryCache();
  let calls = 0;

  const fetcher = async () => {
    calls += 1;
    await new Promise((r) => setTimeout(r, 15));
    return { count: calls };
  };

  const [a, b] = await Promise.all([
    fetchWithCache('students:sch-1:page1', fetcher, { ttlMs: 5000 }),
    fetchWithCache('students:sch-1:page1', fetcher, { ttlMs: 5000 }),
  ]);
  assert.equal(calls, 1);
  assert.deepEqual(a, { count: 1 });
  assert.deepEqual(b, { count: 1 });

  const c = await fetchWithCache('students:sch-1:page1', fetcher, { ttlMs: 5000 });
  assert.equal(calls, 1);
  assert.deepEqual(c, { count: 1 });
  assert.equal(getQueryCacheSize(), 1);

  const removed = invalidateQueryPrefix('students:sch-1:');
  assert.equal(removed, 1);
  assert.equal(getQueryCacheSize(), 0);
});

test('optimisticSync computes stable version checksums and detects concurrent edits', () => {
  const v1 = computeRecordVersion({ id: 'g1', midtermScore: 18, finalScore: 25 });
  const v2 = computeRecordVersion({ finalScore: 25, id: 'g1', midtermScore: 18 });
  assert.equal(v1, v2);

  const staleTs = detectOptimisticConflict({
    expectedUpdatedAt: '2026-12-01T10:00:00.000Z',
    remoteUpdatedAt: '2026-12-01T10:05:00.000Z',
  });
  assert.equal(staleTs.conflict, true);
  assert.equal(staleTs.reason, 'stale_timestamp');

  const hashMismatch = detectOptimisticConflict({
    expectedHash: v1,
    remoteHash: computeRecordVersion({ id: 'g1', midtermScore: 20, finalScore: 25 }),
  });
  assert.equal(hashMismatch.conflict, true);
  assert.equal(hashMismatch.reason, 'checksum_mismatch');

  const clean = detectOptimisticConflict({
    expectedUpdatedAt: '2026-12-01T10:05:00.000Z',
    remoteUpdatedAt: '2026-12-01T10:05:00.000Z',
    expectedHash: v1,
    remoteHash: v2,
  });
  assert.equal(clean.conflict, false);
});

test('buildOfflineIdempotencyKey produces deterministic keys per mutation payload', () => {
  const keyA = buildOfflineIdempotencyKey({
    actionType: 'attendance',
    userId: 'usr-1',
    schoolId: 'sch-1',
    payload: { studentId: 'stu-1', status: 'present', extra: { date: '2026-12-02' } },
  });
  const keyB = buildOfflineIdempotencyKey({
    actionType: 'attendance',
    userId: 'usr-1',
    schoolId: 'sch-1',
    payload: { studentId: 'stu-1', status: 'present', extra: { date: '2026-12-02' } },
  });
  const keyC = buildOfflineIdempotencyKey({
    actionType: 'attendance',
    userId: 'usr-1',
    schoolId: 'sch-1',
    payload: { studentId: 'stu-1', status: 'absent', extra: { date: '2026-12-02' } },
  });

  assert.equal(keyA, keyB);
  assert.notEqual(keyA, keyC);
  assert.ok(keyA.startsWith('idem-attendance-'));
});

test('offlineSchoolCache AES-GCM encryption round-trips snapshots and blocks wrong keys', async () => {
  assert.equal(isWebCryptoAesGcmAvailable(), true);
  const keyBytes = generateAesGcmKeyBytes();
  const wrongKey = generateAesGcmKeyBytes();

  const sample = {
    schoolId: 'sch-1',
    students: [{ id: 's1', firstNameTh: 'สมชาย', gpa: 3.75 }],
  };

  const encrypted = await encryptJsonWithAesGcm(sample, keyBytes);
  assert.equal(encrypted.alg, 'AES-GCM');
  assert.equal(encrypted.v, 1);
  assert.equal(encrypted.ciphertextBase64.includes('สมชาย'), false);

  const decrypted = await decryptJsonWithAesGcm<typeof sample>(encrypted, keyBytes);
  assert.deepEqual(decrypted, sample);

  await assert.rejects(() => decryptJsonWithAesGcm(encrypted, wrongKey));
});

test('paginatedQueries escapes PostgREST filter injection characters and slices local rows cleanly', () => {
  const escaped = escapePostgrestLike('somchai,status.eq.inactive(100%_test\\x)');
  assert.equal(escaped.includes(','), false);
  assert.equal(escaped.includes('('), false);
  assert.equal(escaped.includes(')'), false);
  assert.equal(escaped.includes('\\%'), true);
  assert.equal(escaped.includes('\\_'), true);

  const page = paginateLocalRows([1, 2, 3, 4, 5], 2, 2);
  assert.deepEqual(page.rows, [3, 4]);
  assert.equal(page.total, 5);
  assert.equal(page.totalPages, 3);
  assert.equal(page.fromServer, false);
});

test('clientTelemetry scrubs tokens/national IDs and deduplicates bursts', async () => {
  resetTelemetryDedupeForTests();
  const cleaned = sanitizeTelemetryText('Bearer secret-token-123 NID 1234567890123');
  assert.equal(cleaned.includes('secret-token-123'), false);
  assert.equal(cleaned.includes('1234567890123'), false);

  const origFetch = globalThis.fetch;
  let fetchCalls = 0;
  globalThis.fetch = (async () => {
    fetchCalls += 1;
    return new Response(JSON.stringify({ ok: true }), { status: 202 });
  }) as typeof fetch;

  try {
    const first = await reportClientError({ kind: 'runtime', message: 'Boom' }, 10_000);
    const dup = await reportClientError({ kind: 'runtime', message: 'Boom' }, 12_000);
    const afterWindow = await reportClientError({ kind: 'runtime', message: 'Boom' }, 30_000);
    assert.equal(first, true);
    assert.equal(dup, false);
    assert.equal(afterWindow, true);
    assert.equal(fetchCalls, 2);
  } finally {
    globalThis.fetch = origFetch;
  }
});
