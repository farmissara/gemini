function replaceFullThaiGradeNames(value: string): string {
  return value
    .replace(/(?:ระดับชั้น\s*)?(?:ชั้น\s*)?ประถมศึกษาปีที่\s*(\d{1,2})(?:\s*\([^)]*\))?/gi, 'ป.$1')
    .replace(/(?:ระดับชั้น\s*)?(?:ชั้น\s*)?ประถมปีที่\s*(\d{1,2})(?:\s*\([^)]*\))?/gi, 'ป.$1')
    .replace(/(?:ระดับชั้น\s*)?(?:ชั้น\s*)?ประถมศึกษา\s*(\d{1,2})(?:\s*\([^)]*\))?/gi, 'ป.$1')
    .replace(/(?:ระดับชั้น\s*)?(?:ชั้น\s*)?มัธยมศึกษาปีที่\s*(\d{1,2})(?:\s*\([^)]*\))?/gi, 'ม.$1')
    .replace(/(?:ระดับชั้น\s*)?(?:ชั้น\s*)?มัธยมปีที่\s*(\d{1,2})(?:\s*\([^)]*\))?/gi, 'ม.$1')
    .replace(/(?:ระดับชั้น\s*)?(?:ชั้น\s*)?มัธยมศึกษา\s*(\d{1,2})(?:\s*\([^)]*\))?/gi, 'ม.$1')
    .replace(/(?:ระดับชั้น\s*)?(?:ชั้น\s*)?อนุบาลปีที่\s*(\d{1,2})(?:\s*\([^)]*\))?/gi, 'อ.$1')
    .replace(/(?:ระดับชั้น\s*)?(?:ชั้น\s*)?อนุบาล\s*(\d{1,2})(?:\s*\([^)]*\))?/gi, 'อ.$1');
}

export function normalizeThaiGradeLevel(value?: string | null): string {
  const raw = (value || '').normalize('NFC').trim();
  if (!raw) return '';

  const replaced = replaceFullThaiGradeNames(raw);
  const thaiMatch = replaced.match(/([อปม])\s*\.?\s*(\d{1,2})/i);
  if (thaiMatch) {
    const prefix = thaiMatch[1].toLowerCase();
    const number = thaiMatch[2];
    if (prefix === 'อ') return `อนุบาล ${number} (K.${number})`;
    if (prefix === 'ป') return `ประถมศึกษาปีที่ ${number} (P.${number})`;
    if (prefix === 'ม') return `มัธยมศึกษาปีที่ ${number} (M.${number})`;
  }

  const enMatch = replaced.match(/\b(K|P|M)\.?\s*(\d{1,2})\b/i);
  if (enMatch) {
    const prefix = enMatch[1].toLowerCase();
    const number = enMatch[2];
    if (prefix === 'k') return `อนุบาล ${number} (K.${number})`;
    if (prefix === 'p') return `ประถมศึกษาปีที่ ${number} (P.${number})`;
    if (prefix === 'm') return `มัธยมศึกษาปีที่ ${number} (M.${number})`;
  }

  return raw;
}

export function extractShortThaiGradePrefix(gradeLevel?: string | null): string {
  const raw = (gradeLevel || '').normalize('NFC').trim();
  if (!raw) return '';
  const replaced = replaceFullThaiGradeNames(raw);
  const thaiMatch = replaced.match(/(?:^|\s)([อปม])\s*\.?\s*(\d{1,2})(?=$|\s|\/|\(|-)/);
  if (thaiMatch) {
    return `${thaiMatch[1]}.${thaiMatch[2]}`;
  }
  const enMatch = replaced.match(/(?:^|\s)\(?([kpmg])\s*\.?\s*(\d{1,2})\)?(?=$|\s|\/|\(|-)/i);
  if (enMatch) {
    const map: Record<string, string> = { k: 'อ', p: 'ป', m: 'ม' };
    const thaiPrefix = map[enMatch[1].toLowerCase()];
    if (thaiPrefix) return `${thaiPrefix}.${enMatch[2]}`;
  }
  return '';
}

export function canonicalSchoolRoom(gradeLevel?: string | null, room?: string | null): string {
  const gradePrefix = extractShortThaiGradePrefix(gradeLevel || '');
  const rawRoom = (room || '').normalize('NFC').trim();
  if (!rawRoom) return gradePrefix;

  const roomKey = normalizeTimetableRoomKey(rawRoom);
  if (!roomKey) return gradePrefix;

  if (roomKey === gradePrefix?.toLocaleLowerCase()) return gradePrefix;
  if (!roomKey.includes('/') && roomKey === normalizeTimetableRoomKey(gradeLevel || '').toLocaleLowerCase()) {
    return gradePrefix;
  }

  const roomGradePrefix = extractShortThaiGradePrefix(roomKey);
  if (roomGradePrefix) {
    if (roomKey.includes('/')) return normalizeTimetableRoomKey(roomKey);
    return gradePrefix;
  }

  if (!gradePrefix) return normalizeTimetableRoomKey(roomKey);
  if (roomKey.includes('/')) {
    const [roomGrade, ...roomParts] = roomKey.split('/');
    if (extractShortThaiGradePrefix(roomGrade)) {
      return normalizeTimetableRoomKey([roomGrade, ...roomParts].join('/'));
    }
  }
  return normalizeTimetableRoomKey(`${gradePrefix}/${roomKey}`);
}

export function normalizeTimetableRoomKey(value?: string | null): string {
  const raw = (value || '')
    .normalize('NFC')
    .trim()
    .replace(/^(?:ห้องเรียน|ห้อง|room|class)\s*/i, '');
  if (!raw) return '';

  const withShortGrades = replaceFullThaiGradeNames(raw)
    .replace(/(^|\s)([อปม])\s*\.?\s*(\d{1,2})(?=$|\s|\/|\(|-)/g, '$1$2.$3')
    .replace(/\s*\/\s*/g, '/')
    .replace(/\s+/g, ' ')
    .trim();

  return withShortGrades.toLocaleLowerCase();
}

export function isSameTimetableRoom(roomA?: string | null, roomB?: string | null): boolean {
  const keyA = normalizeTimetableRoomKey(roomA);
  const keyB = normalizeTimetableRoomKey(roomB);
  return Boolean(keyA && keyB && keyA === keyB);
}

export function dedupeTimetableRooms(groups: ReadonlyArray<ReadonlyArray<string | null | undefined>>): string[] {
  const seen = new Map<string, string>();
  for (const group of groups) {
    for (const rawRoom of group) {
      const label = (rawRoom || '').normalize('NFC').trim();
      if (!label) continue;
      const key = normalizeTimetableRoomKey(label);
      if (!key || seen.has(key)) continue;
      seen.set(key, label);
    }
  }
  return [...seen.values()];
}

export function findHomeroomTeachersForRoom<T extends { homeroomClasses?: string[] }>(
  teachers: ReadonlyArray<T>,
  classRoom?: string | null,
): T[] {
  const targetKey = normalizeTimetableRoomKey(classRoom);
  if (!targetKey) return [];
  const targetGrade = extractShortThaiGradePrefix(targetKey);
  return teachers.filter((teacher) =>
    (teacher.homeroomClasses || []).some((room) => {
      const roomKey = normalizeTimetableRoomKey(room);
      if (roomKey === targetKey) return true;
      if (!roomKey) return false;
      if (!targetGrade) return false;
      const teacherGrade = extractShortThaiGradePrefix(roomKey);
      if (teacherGrade !== targetGrade) return false;
      return !targetKey.includes('/');
    })
  );
}
