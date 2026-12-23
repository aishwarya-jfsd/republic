import test from 'node:test';
import assert from 'node:assert/strict';
import { createRepSession } from '../src/rep-session.js';
import { createWorkoutClock } from '../src/workout-clock.js';

test('webcam and summary share the count after the camera stops', () => {
  const reps = createRepSession();
  const clock = createWorkoutClock();
  let webcamCount;
  let summaryCount;
  reps.subscribe((count) => { webcamCount = count; });
  reps.subscribe((count) => { summaryCount = count; });
  clock.start(60, 1000);
  reps.add();
  clock.finish(5000);
  // Stopping the camera does not reset the shared session.
  assert.equal(webcamCount, 1);
  assert.equal(summaryCount, 1);
  assert.equal(reps.count, 1);
  reps.reset();
  assert.equal(webcamCount, 0);
  assert.equal(summaryCount, 0);
});

test('reset subscribers can clear detector tracking explicitly', () => {
  const reps = createRepSession();
  let resets = 0;
  reps.subscribe((count, reset) => { if (reset) resets++; });
  reps.add(2);
  assert.equal(resets, 0);
  reps.reset();
  assert.equal(resets, 1);
  assert.equal(reps.count, 0);
});
