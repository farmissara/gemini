export const DEFAULT_THAI_INTERNATIONAL_GRADE_MAPPING: Record<string, string> = {
  'อนุบาล 1': 'K1',
  'อนุบาล 2': 'K2',
  'อนุบาล 3': 'K3',
  'ป.1': 'Grade 1',
  'ป.2': 'Grade 2',
  'ป.3': 'Grade 3',
  'ป.4': 'Grade 4',
  'ป.5': 'Grade 5',
  'ป.6': 'Grade 6',
  'ม.1': 'Grade 7',
  'ม.2': 'Grade 8',
  'ม.3': 'Grade 9',
  'ม.4': 'Grade 10',
  'ม.5': 'Grade 11',
  'ม.6': 'Grade 12',
};

export function normalizeGradeCrosswalkKey(value?: string | null): string {
  const raw = (value || '').normalize('NFC').trim();
  const thai = raw.match(/(?:^|\s)([อปม])\s*\.?\s*(\d{1,2})(?=$|\s|\/|\(|-)/i);
  if (thai) return thai[1] === 'อ'
    ? `อนุบาล ${thai[2]}`
    : `${thai[1]}.${thai[2]}`;

  const kindergarten = raw.match(/อนุบาล\s*(\d{1,2})/i);
  if (kindergarten) return `อนุบาล ${kindergarten[1]}`;
  const primary = raw.match(/(?:ประถม(?:ศึกษาปีที่)?|P\.?)\s*(\d{1,2})/i);
  if (primary) return `ป.${primary[1]}`;
  const secondary = raw.match(/(?:มัธยม(?:ศึกษาปีที่)?|M\.?)\s*(\d{1,2})/i);
  if (secondary) return `ม.${secondary[1]}`;
  return raw;
}

export function resolveInternationalGrade(
  thaiGradeLevel?: string | null,
  mapping?: Record<string, string> | null,
): string {
  const key = normalizeGradeCrosswalkKey(thaiGradeLevel);
  return (mapping || {})[key] || DEFAULT_THAI_INTERNATIONAL_GRADE_MAPPING[key] || '';
}
