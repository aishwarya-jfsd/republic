import { createWorkoutClock, formatTime } from './workout-clock.js';

export function createWorkoutTimer(container, reps, onComplete = () => {}, getExercise = () => 'Squats') {
  const clock = createWorkoutClock();
  const panel = document.createElement('section');
  panel.className = 'workout-panel tool-card';
  panel.innerHTML = `
    <button type="button" class="workout-toggle" aria-expanded="false">Workout timer</button>
    <div class="workout-content" hidden>
      <label>Duration
        <select>
          <option value="60">1 minute</option>
          <option value="180">3 minutes</option>
          <option value="300">5 minutes</option>
          <option value="600">10 minutes</option>
        </select>
      </label>
      <div class="workout-time" role="timer">01:00</div>
      <progress max="1" value="0" aria-label="Workout progress"></progress>
      <div class="workout-actions">
        <button type="button" class="workout-start">Start</button>
        <button type="button" class="workout-finish">Finish</button>
        <button type="button" class="workout-reset">Reset timer</button>
      </div>
    </div>
    <section class="workout-completion" hidden aria-label="Workout summary">
      <h2>Workout complete</h2>
      <p class="completion-summary" role="status"></p>
      <button type="button" class="summary-close">Close summary</button>
    </section>
  `;
  container.appendChild(panel);
  const toggle = panel.querySelector('.workout-toggle');
  const content = panel.querySelector('.workout-content');
  const duration = panel.querySelector('select');
  const time = panel.querySelector('.workout-time');
  const progress = panel.querySelector('progress');
  const start = panel.querySelector('.workout-start');
  const finish = panel.querySelector('.workout-finish');
  const reset = panel.querySelector('.workout-reset');
  const completion = panel.querySelector('.workout-completion');
  const summary = panel.querySelector('.completion-summary');
  let announced = false;
  let interval = 0;

  function updateSummary() {
    const state = clock.snapshot(performance.now());
    if (state.state === 'complete') {
      summary.textContent = 'Time ' + formatTime(state.elapsed) + ' · ' + getExercise() + ' reps ' + reps.count;
    }
  }
  reps.subscribe(updateSummary);

  function refresh() {
    const state = clock.tick(performance.now());
    time.textContent = formatTime(state.state === 'ready' ? Number(duration.value) : state.remaining);
    progress.value = state.elapsed / state.duration;
    start.textContent = state.state === 'running' ? 'Pause' : state.state === 'paused' ? 'Resume' : 'Start';
    finish.disabled = state.state === 'ready' || state.state === 'complete';
    duration.disabled = state.state === 'running' || state.state === 'paused';
    toggle.textContent = state.state === 'running' ? 'Workout · ' + formatTime(state.remaining) : 'Workout timer';

    if (state.state === 'complete' && !announced) {
      announced = true;
      if (document.pointerLockElement) document.exitPointerLock();
      onComplete();
      updateSummary();
      completion.hidden = false;
      content.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      completion.scrollIntoView({ block: 'nearest' });
    }
    if (state.state !== 'running' && interval) {
      clearInterval(interval);
      interval = 0;
    }
  }
  function schedule() {
    if (!interval) interval = setInterval(refresh, 100);
    refresh();
  }

  toggle.addEventListener('click', () => {
    content.hidden = !content.hidden;
    toggle.setAttribute('aria-expanded', String(!content.hidden));
    refresh();
  });
  start.addEventListener('click', () => {
    const state = clock.snapshot(performance.now());
    if (state.state === 'running') {
      clock.pause(performance.now());
      refresh();
    } else {
      announced = false;
      completion.hidden = true;
      clock.start(Number(duration.value), performance.now());
      schedule();
    }
  });
  finish.addEventListener('click', () => {
    clock.finish(performance.now());
    refresh();
  });
  reset.addEventListener('click', () => {
    clock.reset();
    announced = false;
    completion.hidden = true;
    refresh();
  });
  duration.addEventListener('change', () => {
    const state = clock.snapshot(performance.now());
    if (state.state === 'ready' || state.state === 'complete') {
      clock.reset();
      announced = false;
      completion.hidden = true;
      refresh();
    }
  });
  panel.querySelector('.summary-close').addEventListener('click', () => { completion.hidden = true; });
  refresh();
}
