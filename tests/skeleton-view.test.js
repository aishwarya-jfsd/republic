import test from 'node:test';
import assert from 'node:assert/strict';
import { skeletonSegments, createSkeletonView, createOneEuroFilter } from '../src/skeleton-view.js';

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

test('preview paints a dark grid, gold lines and glowing joints without video', () => {
  const calls = [];
  const ctx = {
    fillRect(...args) { calls.push(['background', this.fillStyle, ...args]); },
    save: () => {},
    restore: () => {},
    beginPath: () => {},
    moveTo: (...args) => calls.push(['move', ...args]),
    lineTo: (...args) => calls.push(['line', ...args]),
    arc: (...args) => calls.push(['joint', ...args]),
    fill: () => {},
    stroke() { calls.push(['stroke', this.strokeStyle, this.shadowBlur]); }
  };
  const canvas = { width: 320, height: 240, getContext: () => ctx };
  const view = createSkeletonView(canvas);
  const points = [];
  points[23] = { x: 0.25, y: 0.4 };
  points[25] = { x: 0.25, y: 0.6 };
  points[0] = { x: 0.5, y: 0.1 };
  view.draw(points, 640, 480);
  assert.ok(calls.some((call) => call[0] === 'background' && call[1] === '#050505'));
  assert.ok(calls.some((call) => call[0] === 'stroke' && call[1] === 'rgba(211, 164, 78, 0.12)'));
  assert.ok(calls.some((call) => call[0] === 'stroke' && call[1] === '#edc574'));
  assert.equal(calls.filter((call) => call[0] === 'joint').length, 2);
  assert.ok(calls.some((call) => call[0] === 'move' && call[1] === 240 && call[2] === 96));
  assert.ok(calls.some((call) => call[0] === 'line' && call[1] === 240 && call[2] === 144));
  view.clear();
});

test('drawing filter smooths landmark jitter and resets after tracking loss', () => {
  const filter = createOneEuroFilter();
  filter.filter({ x: 0.2, y: 0.4 }, 1000);
  const smoothed = filter.filter({ x: 0.8, y: 0.4 }, 1016);
  assert.ok(smoothed.x > 0.2 && smoothed.x < 0.8);
  assert.equal(smoothed.y, 0.4);
  filter.reset();
  assert.equal(filter.filter({ x: 0.8, y: 0.4 }, 2000).x, 0.8);
});
