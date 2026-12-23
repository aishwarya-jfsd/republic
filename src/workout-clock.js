export function createWorkoutClock() {
  let state = 'ready';
  let duration = 60;
  let elapsed = 0;
  let startedAt = 0;
  let reps = 0;

  function currentElapsed(now) {
    return Math.min(duration, elapsed + (state === 'running' ? Math.max(0, now - startedAt) / 1000 : 0));
  }
  function snapshot(now) {
    const used = currentElapsed(now);
    return { state, duration, elapsed: used, remaining: Math.max(0, duration - used), reps };
  }

  return {
    snapshot,
    start(seconds, now) {
      if (state === 'running') return;
      if (state !== 'paused') {
        duration = Math.max(1, Math.min(3600, seconds));
        elapsed = 0;
        reps = 0;
      }
      startedAt = now;
      state = 'running';
    },
    pause(now) {
      if (state !== 'running') return;
      elapsed = currentElapsed(now);
      state = elapsed >= duration ? 'complete' : 'paused';
    },
    tick(now) {
      if (state === 'running' && currentElapsed(now) >= duration) {
        elapsed = duration;
        state = 'complete';
      }
      return snapshot(now);
    },
    finish(now) {
      if (state !== 'running' && state !== 'paused') return;
      elapsed = currentElapsed(now);
      state = 'complete';
    },
    reset() {
      state = 'ready';
      elapsed = 0;
      reps = 0;
    },
    addReps(count = 1) {
      if (state === 'running') reps += Math.max(0, Math.floor(count));
    }
  };
}

export function formatTime(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  return String(Math.floor(whole / 60)).padStart(2, '0') + ':' + String(whole % 60).padStart(2, '0');
}
