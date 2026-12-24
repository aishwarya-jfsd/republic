import test from 'node:test';
import assert from 'node:assert/strict';
import { createExerciseCounter, EXERCISE_INFO } from '../src/exercise-counters.js';

function armPose(degrees) {
  const radians = degrees * Math.PI / 180;
  const world = [];
  world[11] = { x: 0, y: 0, z: 0, visibility: 1 };
  world[13] = { x: 0, y: -1, z: 0, visibility: 1 };
  world[15] = { x: Math.sin(radians), y: -1 + Math.cos(radians), z: 0, visibility: 1 };
  const image = [];
  for (const index of [11, 13, 15]) image[index] = { x: 0.5, y: 0.5, visibility: 1 };
  return { world, image };
}

function pressPose(degrees) {
  const radians = degrees * Math.PI / 180;
  const world = [];
  world[23] = { x: 0, y: 1, z: 0, visibility: 1 };
  world[11] = { x: 0, y: 0, z: 0, visibility: 1 };
  world[13] = { x: Math.sin(radians), y: Math.cos(radians), z: 0, visibility: 1 };
  world[15] = { x: world[13].x * 2, y: world[13].y * 2, z: 0, visibility: 1 };
  const image = [];
  for (const index of [23, 11, 13, 15]) image[index] = { x: 0.5, y: 0.5, visibility: 1 };
  return { world, image };
}

test('bicep curls count a full curl using one visible arm', () => {
  const counter = createExerciseCounter('bicepCurls');
  let now = 1000;
  let state;
  for (const angle of [170, 120, 75, 100, 150, 170]) {
    for (let i = 0; i < 5; i++) {
      const pose = armPose(angle);
      state = counter.update(pose.world, now += 100, pose.image);
    }
  }
  assert.equal(state.count, 1);
  assert.equal(state.side, 'left');
  assert.equal(EXERCISE_INFO.bicepCurls.demoOnly, false);
});

test('bicep curls name a missing shoulder', () => {
  const counter = createExerciseCounter('bicepCurls');
  const pose = armPose(170);
  pose.image[11].x = -0.1;
  assert.match(counter.update(pose.world, 1000, pose.image).feedback, /shoulder in view/);
});

test('shoulder press counts a full press using one visible arm', () => {
  const counter = createExerciseCounter('shoulderPress');
  let now = 1000;
  let state;
  for (const angle of [65, 65, 120, 165, 165, 165, 120, 65, 65]) {
    for (let i = 0; i < 4; i++) {
      const pose = pressPose(angle);
      state = counter.update(pose.world, now += 100, pose.image);
    }
  }
  assert.equal(state.count, 1);
  assert.equal(state.side, 'left');
  assert.equal(EXERCISE_INFO.shoulderPress.demoOnly, false);
});
