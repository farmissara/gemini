import assert from 'node:assert/strict';
import test from 'node:test';
import { computeScaledDimensions, jpegDataUrlToBlob } from './imageCompression.ts';

test('computeScaledDimensions preserves small dimensions and scales large landscapes/portraits proportionally', () => {
  assert.deepEqual(computeScaledDimensions(400, 300, 960), { width: 400, height: 300 });
  assert.deepEqual(computeScaledDimensions(1920, 1080, 540), { width: 540, height: 304 });
  assert.deepEqual(computeScaledDimensions(1200, 2400, 960), { width: 480, height: 960 });
  assert.deepEqual(computeScaledDimensions(0, -5, 320), { width: 320, height: 320 });
});

test('jpegDataUrlToBlob converts JPEG data URLs without fetch', () => {
  const blob = jpegDataUrlToBlob('data:image/jpeg;base64,/9j/4AAQ');
  assert.equal(blob.type, 'image/jpeg');
  assert.equal(blob.size, 6);
});

test('jpegDataUrlToBlob rejects non-JPEG data URLs', () => {
  assert.throws(
    () => jpegDataUrlToBlob('data:image/png;base64,iVBORw0KGgo'),
    /รูปถ่ายไม่ใช่ไฟล์ JPEG/,
  );
});
