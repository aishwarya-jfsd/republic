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

test('counts using one leg without head or opposite-leg landmarks', () => {
  const counter = createSquatCounter();
  let now = 1000;
  let state;
  for (const angle of [170, 130, 90, 115, 170]) {
    for (let i = 0; i < 8; i++) {
      const world = pose(angle);
      const image = [];
      for (const index of [23, 25, 27]) image[index] = { x: 0.5, y: 0.5, visibility: 0.8 };
      state = counter.update(world, now += 100, image);
    }
  }
  assert.equal(state.reps, 1);
  assert.equal(state.side, 'left');
});

test('reports the missing joint on the best visible leg', () => {
  const counter = createSquatCounter();
  const world = pose(170);
  const image = [];
  image[23] = { x: 0.4, y: 0.4, visibility: 0.9 };
  image[25] = { x: 0.4, y: 0.6, visibility: 0.9 };
  image[27] = { x: 0.4, y: 1.1, visibility: 0.9 };
  assert.match(counter.update(world, 1000, image).feedback, /Left ankle not visible/);
  image[27] = { x: 0.4, y: 0.9, visibility: 0.2 };
  assert.match(counter.update(world, 1100, image).feedback, /Left ankle not visible/);
  assert.match(counter.update(undefined, 1200, null).feedback, /Hip, knee and ankle not visible/);
});

test('uses the right leg when the left leg is absent', () => {
  const counter = createSquatCounter();
  const world = [];
  const left = pose(170);
  for (const [from, to] of [[23, 24], [25, 26], [27, 28]]) world[to] = left[from];
  const image = [];
  for (const index of [24, 26, 28]) image[index] = { x: 0.5, y: 0.5, visibility: 0.7 };
  assert.equal(counter.update(world, 1000, image).side, 'right');
});
