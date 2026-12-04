import type { SchoolData } from './supabase';

const DATABASE_NAME = 'baanpakkru-offline-cache';
const DATABASE_VERSION = 2;
const STORE_NAME = 'school-snapshots';
const KEY_STORE_NAME = 'snapshot-keys';

export interface EncryptedSnapshotEnvelope {
  v: 1;
  alg: 'AES-GCM';
  ivBase64: string;
  ciphertextBase64: string;
}

interface SchoolSnapshot {
  key: string;
  schoolId: string;
  userId: string;
  savedAt: string;
  encrypted?: EncryptedSnapshotEnvelope;
  data?: SchoolData;
}

interface UserSnapshotKeyRecord {
  userId: string;
  rawKeyBase64: string;
  updatedAt: string;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function isWebCryptoAesGcmAvailable(): boolean {
  return (
    typeof globalThis !== 'undefined' &&
    Boolean(globalThis.crypto?.subtle) &&
    typeof globalThis.crypto.getRandomValues === 'function'
  );
}

export function generateAesGcmKeyBytes(): Uint8Array {
  const bytes = new Uint8Array(32);
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}

export async function encryptJsonWithAesGcm<T>(
  value: T,
  rawKeyBytes: Uint8Array,
): Promise<EncryptedSnapshotEnvelope> {
  const keyCopy = new Uint8Array(rawKeyBytes);
  const cryptoKey = await globalThis.crypto.subtle.importKey(
    'raw',
    keyCopy,
    { name: 'AES-GCM' },
    false,
    ['encrypt'],
  );
  const iv = new Uint8Array(12);
  globalThis.crypto.getRandomValues(iv);
  const encoded = new TextEncoder().encode(JSON.stringify(value));
  const encryptedBuffer = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    encoded,
  );
  return {
    v: 1,
    alg: 'AES-GCM',
    ivBase64: bytesToBase64(iv),
    ciphertextBase64: bytesToBase64(new Uint8Array(encryptedBuffer)),
  };
}

export async function decryptJsonWithAesGcm<T>(
  envelope: EncryptedSnapshotEnvelope,
  rawKeyBytes: Uint8Array,
): Promise<T> {
  const keyCopy = new Uint8Array(rawKeyBytes);
  const cryptoKey = await globalThis.crypto.subtle.importKey(
    'raw',
    keyCopy,
    { name: 'AES-GCM' },
    false,
    ['decrypt'],
  );
  const iv = new Uint8Array(base64ToBytes(envelope.ivBase64));
  const ciphertext = new Uint8Array(base64ToBytes(envelope.ciphertextBase64));
  const decryptedBuffer = await globalThis.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    ciphertext,
  );
  return JSON.parse(new TextDecoder().decode(decryptedBuffer)) as T;
}

function openCacheDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('เบราว์เซอร์นี้ไม่รองรับ IndexedDB'));
      return;
    }
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(KEY_STORE_NAME)) {
        db.createObjectStore(KEY_STORE_NAME, { keyPath: 'userId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('เปิดคลังข้อมูลออฟไลน์ไม่สำเร็จ'));
  });
}

function snapshotKey(userId: string, schoolId: string): string {
  return `${userId}:${schoolId}`;
}

async function getOrCreateUserKeyBytes(db: IDBDatabase, userId: string): Promise<Uint8Array> {
  const existing = await new Promise<UserSnapshotKeyRecord | undefined>((resolve, reject) => {
    const tx = db.transaction(KEY_STORE_NAME, 'readonly');
    const req = tx.objectStore(KEY_STORE_NAME).get(userId);
    req.onsuccess = () => resolve(req.result as UserSnapshotKeyRecord | undefined);
    req.onerror = () => reject(req.error || new Error('อ่านกุญแจเข้ารหัสในเครื่องไม่สำเร็จ'));
  });
  if (existing?.rawKeyBase64) {
    return base64ToBytes(existing.rawKeyBase64);
  }
  const freshKey = generateAesGcmKeyBytes();
  const record: UserSnapshotKeyRecord = {
    userId,
    rawKeyBase64: bytesToBase64(freshKey),
    updatedAt: new Date().toISOString(),
  };
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(KEY_STORE_NAME, 'readwrite');
    tx.objectStore(KEY_STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('บันทึกกุญแจเข้ารหัสไม่สำเร็จ'));
  });
  return freshKey;
}

async function readUserKeyBytesIfPresent(db: IDBDatabase, userId: string): Promise<Uint8Array | null> {
  if (!db.objectStoreNames.contains(KEY_STORE_NAME)) return null;
  const record = await new Promise<UserSnapshotKeyRecord | undefined>((resolve, reject) => {
    const tx = db.transaction(KEY_STORE_NAME, 'readonly');
    const req = tx.objectStore(KEY_STORE_NAME).get(userId);
    req.onsuccess = () => resolve(req.result as UserSnapshotKeyRecord | undefined);
    req.onerror = () => reject(req.error || new Error('อ่านกุญแจเข้ารหัสไม่สำเร็จ'));
  });
  return record?.rawKeyBase64 ? base64ToBytes(record.rawKeyBase64) : null;
}

export async function saveSchoolSnapshot(
  userId: string,
  schoolId: string,
  data: SchoolData,
): Promise<void> {
  const db = await openCacheDatabase();
  try {
    // Signed photo URLs expire, and citizen national IDs should not be persisted
    // in browser offline snapshots for PDPA protection.
    const sanitizedData: SchoolData = {
      ...data,
      students: data.students.map((student) => ({ ...student, nationalId: undefined })),
      attendance: data.attendance.map((record) => ({ ...record, photoUrl: undefined })),
    };

    const snapshot: SchoolSnapshot = {
      key: snapshotKey(userId, schoolId),
      schoolId,
      userId,
      savedAt: new Date().toISOString(),
    };

    if (isWebCryptoAesGcmAvailable()) {
      const keyBytes = await getOrCreateUserKeyBytes(db, userId);
      snapshot.encrypted = await encryptJsonWithAesGcm(sanitizedData, keyBytes);
    } else {
      snapshot.data = sanitizedData;
    }

    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      transaction.objectStore(STORE_NAME).put(snapshot);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error('บันทึกสำเนาข้อมูลไม่สำเร็จ'));
      transaction.onabort = () => reject(transaction.error || new Error('ยกเลิกการบันทึกสำเนาข้อมูล'));
    });
  } finally {
    db.close();
  }
}

export async function loadSchoolSnapshot(
  userId: string,
  schoolId: string,
): Promise<(Omit<SchoolSnapshot, 'encrypted' | 'data'> & { data: SchoolData }) | null> {
  const db = await openCacheDatabase();
  try {
    const snapshot = await new Promise<SchoolSnapshot | null>((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const request = transaction.objectStore(STORE_NAME).get(snapshotKey(userId, schoolId));
      request.onsuccess = () => resolve((request.result as SchoolSnapshot | undefined) || null);
      request.onerror = () => reject(request.error || new Error('อ่านสำเนาข้อมูลไม่สำเร็จ'));
    });
    if (!snapshot) return null;

    if (snapshot.encrypted) {
      if (!isWebCryptoAesGcmAvailable()) return null;
      const keyBytes = await readUserKeyBytesIfPresent(db, userId);
      if (!keyBytes) return null;
      try {
        const decrypted = await decryptJsonWithAesGcm<SchoolData>(snapshot.encrypted, keyBytes);
        return {
          key: snapshot.key,
          schoolId: snapshot.schoolId,
          userId: snapshot.userId,
          savedAt: snapshot.savedAt,
          data: decrypted,
        };
      } catch {
        return null;
      }
    }

    if (!snapshot.data) return null;
    return {
      key: snapshot.key,
      schoolId: snapshot.schoolId,
      userId: snapshot.userId,
      savedAt: snapshot.savedAt,
      data: snapshot.data,
    };
  } finally {
    db.close();
  }
}

export async function clearSchoolSnapshotsForUser(userId: string): Promise<void> {
  if (!userId || typeof indexedDB === 'undefined') return;
  const db = await openCacheDatabase();
  try {
    const stores = db.objectStoreNames.contains(KEY_STORE_NAME)
      ? [STORE_NAME, KEY_STORE_NAME]
      : [STORE_NAME];
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(stores, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.openCursor();
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return;
        const snapshot = cursor.value as SchoolSnapshot;
        if (snapshot.userId === userId) cursor.delete();
        cursor.continue();
      };
      if (stores.includes(KEY_STORE_NAME)) {
        transaction.objectStore(KEY_STORE_NAME).delete(userId);
      }
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error('ล้างข้อมูลสำรองในเครื่องไม่สำเร็จ'));
      transaction.onabort = () => reject(transaction.error || new Error('ยกเลิกล้างข้อมูลสำรองในเครื่อง'));
    });
  } finally {
    db.close();
  }
}
