// Offline-First Local Storage Queue & Cloud Synchronization Manager
// Automatically captures actions when internet is disconnected (field trips, remote clinics, etc.)

export type OfflineActionType = 
  | 'attendance'
  | 'period_attendance'
  | 'leave_request'
  | 'behavior'
  | 'grade'
  | 'health_visit'
  | 'homework_submission';

export type OfflineQueuePayload = object;

export interface OfflineQueueItem {
  id: string;
  idempotencyKey?: string;
  userId?: string;
  actionType: OfflineActionType;
  schoolId: string;
  description: string;
  payload: OfflineQueuePayload;
  createdAt: string;
  retryCount: number;
  status: 'pending' | 'syncing' | 'failed' | 'synced';
  lastError?: string;
}

export function buildOfflineIdempotencyKey(params: {
  actionType: OfflineActionType;
  userId: string;
  schoolId: string;
  payload: unknown;
}): string {
  const raw = JSON.stringify({
    a: params.actionType,
    u: params.userId,
    s: params.schoolId,
    p: params.payload ?? null,
  });
  let hash = 0x811c9dc5;
  for (let i = 0; i < raw.length; i += 1) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `idem-${params.actionType}-${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

const STORAGE_KEY_OFFLINE_QUEUE = 'eduverse_offline_sync_queue';

export function getOfflineQueue(): OfflineQueueItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_OFFLINE_QUEUE);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function getOfflineQueueForUser(userId?: string): OfflineQueueItem[] {
  if (!userId) return [];
  return getOfflineQueue().filter((item) => item.userId === userId);
}

export function saveOfflineQueue(items: OfflineQueueItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_OFFLINE_QUEUE, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent('eduverse:offline-queue-changed', { detail: items }));
  } catch (err) {
    console.warn('Failed to save offline queue:', err);
  }
}

export function enqueueOfflineAction(params: {
  actionType: OfflineActionType;
  userId: string;
  schoolId: string;
  description: string;
  payload: OfflineQueuePayload;
}): OfflineQueueItem {
  const payload = params.payload;
  type ComparablePayload = {
    id?: string;
    studentId?: string;
    status?: string;
    remarks?: string;
    extra?: { date?: string; recordType?: string };
  };
  const payloadObj = (payload && typeof payload === 'object' ? payload : {}) as ComparablePayload;
  if (!params.userId) {
    console.warn('Offline action was not queued because no authenticated account owns it.');
    return {
      id: `off-unowned-${Date.now()}`,
      userId: undefined,
      actionType: params.actionType,
      schoolId: params.schoolId,
      description: params.description,
      payload,
      createdAt: new Date().toISOString(),
      retryCount: 0,
      status: 'failed',
      lastError: 'ไม่สามารถระบุบัญชีผู้ใช้ของรายการออฟไลน์ได้',
    };
  }
  const idempotencyKey = buildOfflineIdempotencyKey({
    actionType: params.actionType,
    userId: params.userId,
    schoolId: params.schoolId,
    payload,
  });
  const existing = getOfflineQueue().find((item) => {
    if (item.userId !== params.userId || item.actionType !== params.actionType || item.schoolId !== params.schoolId) return false;
    if (item.idempotencyKey && item.idempotencyKey === idempotencyKey) {
      return Date.now() - new Date(item.createdAt).getTime() < 60_000;
    }
    const itemPayload = (item.payload && typeof item.payload === 'object' ? item.payload : {}) as ComparablePayload;
    if (params.actionType === 'attendance') {
      const queuedDate = itemPayload.extra?.date || new Date(item.createdAt).toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
      return Date.now() - new Date(item.createdAt).getTime() < 10_000 &&
        itemPayload.studentId === payloadObj.studentId &&
        itemPayload.status === payloadObj.status &&
        itemPayload.extra?.recordType === payloadObj.extra?.recordType &&
        queuedDate === (payloadObj.extra?.date || queuedDate) &&
        itemPayload.remarks === payloadObj.remarks;
    }
    return params.actionType === 'health_visit' && itemPayload.id === payloadObj.id;
  });
  if (existing) return existing;

  const item: OfflineQueueItem = {
    id: `off-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    idempotencyKey,
    userId: params.userId,
    actionType: params.actionType,
    schoolId: params.schoolId,
    description: params.description,
    payload,
    createdAt: new Date().toISOString(),
    retryCount: 0,
    status: 'pending',
  };

  const queue = getOfflineQueue();
  saveOfflineQueue([item, ...queue]);
  return item;
}

export function removeOfflineItem(id: string): void {
  const queue = getOfflineQueue();
  saveOfflineQueue(queue.filter(q => q.id !== id));
}

export function clearOfflineQueue(userId?: string): void {
  if (!userId) return;
  saveOfflineQueue(getOfflineQueue().filter((item) => item.userId !== userId));
}

export function isOnlineNow(): boolean {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine;
}

// Process and sync pending queue when online
export async function flushOfflineQueue(
  handler: (item: OfflineQueueItem) => Promise<boolean>,
  userId?: string,
): Promise<{ syncedCount: number; failedCount: number }> {
  if (!userId) return { syncedCount: 0, failedCount: 0 };
  const queue = getOfflineQueueForUser(userId).filter(item => item.status === 'pending' || item.status === 'failed');
  if (queue.length === 0) return { syncedCount: 0, failedCount: 0 };

  let syncedCount = 0;
  let failedCount = 0;
  for (const item of queue) {
    const currentQueue = getOfflineQueue();
    const idx = currentQueue.findIndex(q => q.id === item.id);
    if (idx < 0) continue;

    try {
      currentQueue[idx] = { ...currentQueue[idx], status: 'syncing' };
      saveOfflineQueue(currentQueue);

      const success = await handler(item);
      if (success) {
        syncedCount++;
        // Read the latest queue before changing it so concurrent updates and
        // previous successful removals are not accidentally overwritten.
        saveOfflineQueue(getOfflineQueue().filter(q => q.id !== item.id));
      } else {
        failedCount++;
        saveOfflineQueue(getOfflineQueue().map((queued) => queued.id === item.id
          ? { ...queued, status: 'failed', retryCount: queued.retryCount + 1 }
          : queued));
      }
    } catch (err) {
      failedCount++;
      const message = err instanceof Error ? err.message : String(err);
      saveOfflineQueue(getOfflineQueue().map((queued) => queued.id === item.id
        ? { ...queued, status: 'failed', retryCount: queued.retryCount + 1, lastError: message }
        : queued));
    }
  }

  return { syncedCount, failedCount };
}
