export function createRepSession() {
  let count = 0;
  const listeners = new Set();
  function notify(reset) {
    for (const listener of listeners) listener(count, reset);
  }
  return {
    get count() { return count; },
    add(amount = 1) {
      if (!Number.isFinite(amount) || amount < 1) return;
      count += Math.floor(amount);
      notify(false);
    },
    reset() {
      count = 0;
      notify(true);
    },
    subscribe(listener) {
      listeners.add(listener);
      listener(count, false);
      return () => listeners.delete(listener);
    }
  };
}
