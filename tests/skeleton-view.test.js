import test from 'node:test';
import assert from 'node:assert/strict';
import { skeletonSegments, createSkeletonView } from '../src/skeleton-view.js';

test('only draws visible body connections without face landmarks', () => {
  const points = [];
  points[23] = { x: 0.4, y: 0.4, visibility: 0.9 };
  points[25] = { x: 0.4, y: 0.6, visibility: 0.9 };
  points[27] = { x: 0.4, y: 1.2, visibility: 0.9 };
  points[0] = { x: 0.5, y: 0.1, visibility: 1 };
  assert.deepEqual(skeletonSegments(points), [[points[23], points[25]]]);
  points[25].visibility = 0.2;
  assert.deepEqual(skeletonSegments(points), []);
  assert.deepEqual(skeletonSegments(undefined), []);
});

test('preview paints black and mirrored lines without drawing video', () => {
  const calls = [];
  const ctx = {
    fillRect: (...args) => calls.push(['fill', ...args]),
    beginPath: () => {},
    moveTo: (...args) => calls.push(['move', ...args]),
    lineTo: (...args) => calls.push(['line', ...args]),
    stroke: () => {}
  };
  const canvas = { width: 320, height: 240, getContext: () => ctx };
  const view = createSkeletonView(canvas);
  const points = [];
  points[23] = { x: 0.25, y: 0.4 };
  points[25] = { x: 0.25, y: 0.6 };
  view.draw(points, 640, 480);
  assert.equal(ctx.fillStyle, '#000');
  assert.ok(calls.some((call) => call[0] === 'move' && call[1] === 240 && call[2] === 96));
  assert.ok(calls.some((call) => call[0] === 'line' && call[1] === 240 && call[2] === 144));
  view.clear();
});
