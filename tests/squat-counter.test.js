import test from 'node:test';
import assert from 'node:assert/strict';
import { createSquatCounter, kneeAngle } from '../src/squat-counter.js';

function pose(degrees) {
  const radians = degrees * Math.PI / 180;
  const points = [];
  points[23] = { x: 1, y: 0, z: 0, visibility: 1 };
  points[25] = { x: 0, y: 0, z: 0, visibility: 1 };
  points[27] = { x: Math.cos(radians), y: Math.sin(radians), z: 0, visibility: 1 };
  return points;
}

test('knee angle measures the included angle', () => {
  const p = pose(90);
  assert.ok(Math.abs(kneeAngle(p[23], p[25], p[27]) - 90) < 0.001);
});

test('counts a full squat once and ignores incomplete movement', () => {
  const counter = createSquatCounter();
  let now = 1000;
  const feed = (angle, frames = 8) => {
    let state;
    for (let i = 0; i < frames; i++) state = counter.update(pose(angle), now += 100);
    return state;
  };
  assert.equal(feed(170).reps, 0);
  feed(130);
  assert.equal(feed(165).reps, 0);
  feed(125);
  feed(90);
  feed(115);
  assert.equal(feed(170).reps, 1);
  assert.equal(feed(170).reps, 1);
  counter.reset();
  assert.equal(feed(170).reps, 0);
});

test('lost tracking cannot complete a rep', () => {
  const counter = createSquatCounter();
  let now = 1000;
  for (const angle of [170, 130, 90]) {
    for (let i = 0; i < 8; i++) counter.update(pose(angle), now += 100);
  }
  counter.update(undefined, now += 1000);
  let state;
  for (let i = 0; i < 8; i++) state = counter.update(pose(170), now += 100);
  assert.equal(state.reps, 0);
});
