import type { PromptPayTargetType } from '../types';

function formatTlv(tag: string, value: string): string {
  const len = String(value.length).padStart(2, '0');
  return `${tag}${len}${value}`;
}

export function computeCrc16Ccitt(payload: string): string {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i += 1) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function normalizePromptPayTarget(
  rawTarget: string,
  targetType?: PromptPayTargetType
): { tag: string; formattedValue: string; resolvedType: PromptPayTargetType } {
  const digits = String(rawTarget || '').replace(/[^0-9]/g, '');
  const resolvedType: PromptPayTargetType =
    targetType ||
    (digits.length === 15
      ? 'e_wallet'
      : digits.length === 13
        ? 'tax_id'
        : 'phone');

  if (resolvedType === 'phone') {
    let national = digits;
    if (national.startsWith('0') && national.length === 10) {
      national = `66${national.slice(1)}`;
    } else if (!national.startsWith('66') && national.length === 9) {
      national = `66${national}`;
    }
    return {
      tag: '01',
      formattedValue: national.padStart(13, '0').slice(0, 13),
      resolvedType: 'phone',
    };
  }

  if (resolvedType === 'e_wallet') {
    return {
      tag: '03',
      formattedValue: digits.padStart(15, '0').slice(0, 15),
      resolvedType: 'e_wallet',
    };
  }

  return {
    tag: '02',
    formattedValue: digits.padStart(13, '0').slice(0, 13),
    resolvedType: resolvedType === 'national_id' ? 'national_id' : 'tax_id',
  };
}

export interface BuildPromptPayParams {
  target: string;
  targetType?: PromptPayTargetType;
  amount?: number;
  reference?: string;
}

/**
 * Generates an EMVCo QR payload conforming to Bank of Thailand PromptPay QR standard (AID A000000677010111).
 */
export function buildPromptPayPayload(params: BuildPromptPayParams): string {
  const rawDigits = String(params.target || '').replace(/[^0-9]/g, '');
  if (!rawDigits || /^0+$/.test(rawDigits)) {
    return '';
  }
  const { tag, formattedValue } = normalizePromptPayTarget(params.target, params.targetType);
  if (!formattedValue || /^0+$/.test(formattedValue)) {
    return '';
  }

  const merchantAccountSubTags = [
    formatTlv('00', 'A000000677010111'),
    formatTlv(tag, formattedValue),
  ].join('');

  const hasAmount = typeof params.amount === 'number' && Number.isFinite(params.amount) && params.amount > 0;
  const parts: string[] = [
    formatTlv('00', '01'),
    formatTlv('01', hasAmount ? '12' : '11'),
    formatTlv('29', merchantAccountSubTags),
    formatTlv('53', '764'), // THB ISO 4217
  ];

  if (hasAmount) {
    parts.push(formatTlv('54', Number(params.amount).toFixed(2)));
  }

  parts.push(formatTlv('58', 'TH'));

  const cleanRef = String(params.reference || '')
    .replace(/[^A-Za-z0-9\-_]/g, '')
    .slice(0, 20);
  if (cleanRef) {
    parts.push(formatTlv('62', formatTlv('05', cleanRef)));
  }

  const withoutCrc = `${parts.join('')}6304`;
  return `${withoutCrc}${computeCrc16Ccitt(withoutCrc)}`;
}

export function validatePromptPayPayload(payload: string): boolean {
  const trimmed = String(payload || '').trim();
  if (trimmed.length < 30 || !trimmed.includes('A000000677010111')) return false;
  const crcIndex = trimmed.length - 4;
  const body = trimmed.slice(0, crcIndex);
  const checksum = trimmed.slice(crcIndex).toUpperCase();
  if (!body.endsWith('6304')) return false;
  return computeCrc16Ccitt(body) === checksum;
}
