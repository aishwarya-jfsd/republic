export function createPerformanceMonitor(renderer, container, maxRatio) {
  const display = document.createElement('div');
  display.className = 'fps-counter';
  display.setAttribute('aria-label', 'Rendering frame rate');
  display.textContent = 'FPS —';
  container.appendChild(display);

  let ratio = maxRatio;
  const minRatio = Math.min(0.75, maxRatio);
  let start;
  let previous;
  let frames = 0;
  let expected = 0;
  let slowWindows = 0;
  let fastWindows = 0;

  function reset() {
    start = previous = undefined;
    frames = expected = slowWindows = fastWindows = 0;
  }
  document.addEventListener('visibilitychange', reset);

  return {
    record(time, rendered, target) {
      if (document.hidden) {
        reset();
        return false;
      }
      if (start === undefined) start = previous = time;
      expected += target * Math.max(0, time - previous) / 1000;
      previous = time;
      if (rendered) frames++;
      const elapsed = time - start;
      if (elapsed < 1000) return false;

      const fps = Math.round(frames * 1000 / elapsed);
      display.textContent = fps
        ? 'FPS ' + fps + ' · ' + ratio.toFixed(2) + '×'
        : 'FPS 0 · paused';

      // Lower resolution after sustained missed frames, then recover gradually.
      const pace = expected > 15 ? frames / expected : 1;
      slowWindows = pace < 0.8 ? slowWindows + 1 : 0;
      fastWindows = expected > 15 && pace > 0.95 ? fastWindows + 1 : 0;
      let changed = false;
      if (slowWindows >= 2 && ratio > minRatio) {
        ratio = Math.max(minRatio, ratio - 0.15);
        changed = true;
      } else if (fastWindows >= 5 && ratio < maxRatio) {
        ratio = Math.min(maxRatio, ratio + 0.1);
        changed = true;
      }
      if (changed) {
        renderer.setPixelRatio(ratio);
        slowWindows = fastWindows = 0;
      }
      start = time;
      frames = expected = 0;
      return changed;
    }
  };
}
