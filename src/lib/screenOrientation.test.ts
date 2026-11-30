import assert from 'node:assert/strict';
import test from 'node:test';
import {
  mapPointerDelta,
  mapPointerToElementLocal,
  mapPointerToNdc,
} from './screenOrientation.ts';

test('maps standard unrotated element local coordinates and NDC accurately', () => {
  const rect = { left: 100, top: 50, right: 500, width: 400, height: 200 };
  const local = mapPointerToElementLocal(300, 150, rect, false);
  assert.deepEqual(local, { localX: 200, localY: 100, width: 400, height: 200 });

  const ndcCenter = mapPointerToNdc(300, 150, rect, false);
  assert.deepEqual(ndcCenter, { x: 0, y: 0 });

  const ndcTopLeft = mapPointerToNdc(100, 50, rect, false);
  assert.deepEqual(ndcTopLeft, { x: -1, y: 1 });
});

test('maps 90-degree clockwise CSS landscape coordinates and NDC accurately', () => {
  // Rotated container: visual width 800 spans screen Y (top=0..bottom=800 -> rect.height=800)
  // visual height 400 spans screen X (left=0..right=400 -> rect.width=400)
  const rotatedRect = { left: 0, top: 0, right: 400, width: 400, height: 800 };

  // Visual top-left corresponds to physical screen top-right (clientX=400, clientY=0)
  const topLeftLocal = mapPointerToElementLocal(400, 0, rotatedRect, true);
  assert.deepEqual(topLeftLocal, { localX: 0, localY: 0, width: 800, height: 400 });
  assert.deepEqual(mapPointerToNdc(400, 0, rotatedRect, true), { x: -1, y: 1 });

  // Visual bottom-right corresponds to physical screen bottom-left (clientX=0, clientY=800)
  const bottomRightLocal = mapPointerToElementLocal(0, 800, rotatedRect, true);
  assert.deepEqual(bottomRightLocal, { localX: 800, localY: 400, width: 800, height: 400 });
  assert.deepEqual(mapPointerToNdc(0, 800, rotatedRect, true), { x: 1, y: -1 });

  // Center of rotated canvas
  assert.deepEqual(mapPointerToNdc(200, 400, rotatedRect, true), { x: 0, y: 0 });
});

test('maps pointer drag deltas cleanly for 90-degree rotated camera orbit', () => {
  assert.deepEqual(mapPointerDelta(12, -8, false), { dx: 12, dy: -8 });
  // Dragging visually right = physical down (+dClientY) => dx > 0
  // Dragging visually up = physical right (+dClientX) => dy < 0
  assert.deepEqual(mapPointerDelta(15, 20, true), { dx: 20, dy: -15 });
});
