import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorkoutClock, formatTime } from '../src/workout-clock.js';

test('timer pauses, resumes and completes at its duration', () => {
  const clock = createWorkoutClock();
  clock.start(60, 1000);
  clock.addReps(2);
  clock.pause(11000);
  assert.equal(clock.snapshot(30000).remaining, 50);
  clock.start(60, 30000);
  const state = clock.tick(80000);
  assert.equal(state.state, 'complete');
  assert.equal(state.remaining, 0);
  assert.equal(state.reps, 2);
});

test('manual finish and reset', () => {
  const clock = createWorkoutClock();
  clock.start(180, 1000);
  clock.finish(6500);
  assert.equal(clock.snapshot(6500).state, 'complete');
  clock.reset();
  assert.equal(clock.snapshot(6500).state, 'ready');
  assert.equal(formatTime(61.1), '01:02');
});
