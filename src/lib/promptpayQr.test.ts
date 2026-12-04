import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPromptPayPayload,
  computeCrc16Ccitt,
  normalizePromptPayTarget,
  validatePromptPayPayload,
} from './promptpayQr.ts';

describe('promptpayQr', () => {
  it('formats 10-digit Thai mobile numbers to 0066 country prefix', () => {
    const res = normalizePromptPayTarget('081-234-5678', 'phone');
    assert.equal(res.tag, '01');
    assert.equal(res.formattedValue, '0066812345678');
    assert.equal(res.resolvedType, 'phone');
  });

  it('builds a valid EMVCo PromptPay payload with THB amount and CRC16-CCITT checksum', () => {
    const payload = buildPromptPayPayload({
      target: '0994000123456',
      targetType: 'tax_id',
      amount: 4150.5,
      reference: 'INV-691-0001',
    });

    assert.ok(payload.includes('A000000677010111'));
    assert.ok(payload.includes('5303764')); // THB
    assert.ok(payload.includes('54074150.50'));
    assert.ok(payload.includes('5802TH'));
    assert.ok(validatePromptPayPayload(payload));

    // Verify CRC rejects 1-char tamper
    const tampered = `${payload.slice(0, -1)}${payload.endsWith('0') ? '1' : '0'}`;
    assert.equal(validatePromptPayPayload(tampered), false);
    assert.equal(computeCrc16Ccitt(payload.slice(0, -4)), payload.slice(-4));
  });

  it('returns empty string for empty or all-zero targets', () => {
    assert.equal(buildPromptPayPayload({ target: '0000000000', targetType: 'phone' }), '');
    assert.equal(validatePromptPayPayload('invalid'), false);
  });
});
