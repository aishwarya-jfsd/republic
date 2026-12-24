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

test('jumping jacks count an open and closed position', () => {
  const counter = createExerciseCounter('jumpingJacks');
  const pose = (armsUp, legSpread) => {
    const image = [];
    for (const [index, x, y] of [[11, 0.4, 0.4], [12, 0.6, 0.4], [15, 0.4, armsUp ? 0.1 : 0.7], [16, 0.6, armsUp ? 0.1 : 0.7], [27, 0.5 - legSpread / 2, 0.9], [28, 0.5 + legSpread / 2, 0.9]]) {
      image[index] = { x, y, visibility: 1 };
    }
    const world = image.map((point) => point && ({ ...point, z: 0 }));
    return { world, image };
  };
  const start = pose(false, 0.12);
  let state = counter.update(start.world, 100, start.image);
  const open = pose(true, 0.4);
  state = counter.update(open.world, 200, open.image);
  const closed = pose(false, 0.12);
  state = counter.update(closed.world, 300, closed.image);
  assert.equal(state.count, 1);
  assert.equal(EXERCISE_INFO.jumpingJacks.demoOnly, false);
});

test('lunges count a full bend and return using one visible leg', () => {
  const counter = createExerciseCounter('lunges');
  const legPose = (angle) => {
    const radians = angle * Math.PI / 180;
    const world = [];
    world[23] = { x: 0, y: 1, z: 0, visibility: 1 };
    world[25] = { x: 0, y: 0, z: 0, visibility: 1 };
    world[27] = { x: Math.sin(radians), y: Math.cos(radians), z: 0, visibility: 1 };
    const image = [];
    for (const index of [23, 25, 27]) image[index] = { x: 0.5, y: 0.5, visibility: 1 };
    return { world, image };
  };
  let now = 1000;
  let state;
  for (const angle of [165, 165, 125, 90, 90, 90, 125, 165, 165]) {
    for (let i = 0; i < 4; i++) {
      const pose = legPose(angle);
      state = counter.update(pose.world, now += 100, pose.image);
    }
  }
  assert.equal(state.count, 1);
});

test('calf raises are clearly marked trainer demo only', () => {
  assert.equal(EXERCISE_INFO.calfRaises.demoOnly, true);
  assert.equal(createExerciseCounter('calfRaises'), null);
});

test('leg raises are clearly marked trainer demo only', () => {
  assert.equal(EXERCISE_INFO.legRaises.demoOnly, true);
  assert.equal(createExerciseCounter('legRaises'), null);
});

test('crunches count a curl and return using one visible side', () => {
  const counter = createExerciseCounter('crunches');
  const poseAt = (angle) => {
    const radians = angle * Math.PI / 180;
    const world = [];
    world[11] = { x: 0, y: 1, z: 0, visibility: 1 };
    world[23] = { x: 0, y: 0, z: 0, visibility: 1 };
    world[25] = { x: Math.sin(radians), y: Math.cos(radians), z: 0, visibility: 1 };
    const image = [];
    for (const index of [11, 23, 25]) image[index] = { x: 0.5, y: 0.5, visibility: 1 };
    return { world, image };
  };
  let now = 1000;
  let state;
  for (const angle of [165, 165, 120, 85, 85, 85, 120, 165, 165]) {
    for (let i = 0; i < 4; i++) {
      const pose = poseAt(angle);
      state = counter.update(pose.world, now += 100, pose.image);
    }
  }
  assert.equal(state.count, 1);
});

test('push-ups count an elbow bend and extension using one arm', () => {
  const counter = createExerciseCounter('pushUps');
  let now = 1000;
  let state;
  for (const angle of [170, 120, 75, 75, 75, 110, 160, 170]) {
    for (let i = 0; i < 5; i++) {
      const pose = armPose(angle);
      state = counter.update(pose.world, now += 100, pose.image);
    }
  }
  assert.equal(state.count, 1);
});

test('burpees are clearly marked trainer demo only', () => {
  assert.equal(EXERCISE_INFO.burpees.demoOnly, true);
  assert.equal(createExerciseCounter('burpees'), null);
});

test('plank accumulates hold seconds while shoulder, hip and ankle align', () => {
  const counter = createExerciseCounter('plank');
  const world = [];
  world[11] = { x: 0, y: 1, z: 0, visibility: 1 };
  world[23] = { x: 0, y: 0, z: 0, visibility: 1 };
  world[27] = { x: 0, y: -1, z: 0, visibility: 1 };
  const image = [];
  for (const index of [11, 23, 27]) image[index] = { x: 0.5, y: 0.5, visibility: 1 };
  let state;
  for (let now = 1000; now <= 3000; now += 200) state = counter.update(world, now, image);
  assert.ok(state.holdSeconds >= 1);
  assert.match(state.feedback, /Hold steady/);
});

test('shoulder stretch times an arm-across-chest hold', () => {
  const counter = createExerciseCounter('shoulderStretch');
  const world = [];
  const image = [];
  for (const [index, x, y] of [[11, 0.35, 0.35], [12, 0.65, 0.35], [15, 0.5, 0.35], [16, 0.8, 0.7]]) {
    world[index] = { x, y, z: 0, visibility: 1 };
    image[index] = { x, y, visibility: 1 };
  }
  let state;
  for (let now = 1000; now <= 3000; now += 200) state = counter.update(world, now, image);
  assert.ok(state.holdSeconds >= 1);
  assert.match(state.feedback, /Hold the arm/);
});

test('hamstring stretch times a reach with an extended knee', () => {
  const counter = createExerciseCounter('hamstringStretch');
  const world = [];
  const image = [];
  const points = [[11, 0, 2], [23, 0, 1], [25, 0, 0], [27, 0, -1], [15, 0.05, -1]];
  for (const [index, x, y] of points) {
    world[index] = { x, y, z: 0, visibility: 1 };
    image[index] = { x: 0.5 + x / 10, y: 0.5 - y / 10, visibility: 1 };
  }
  let state;
  for (let now = 1000; now <= 3000; now += 200) state = counter.update(world, now, image);
  assert.ok(state.holdSeconds >= 1);
  assert.match(state.feedback, /Hold the reach/);
});
