const SIDES = [[23, 25, 27], [24, 26, 28]];

export function kneeAngle(hip, knee, ankle) {
  const a = [hip.x - knee.x, hip.y - knee.y, hip.z - knee.z];
  const b = [ankle.x - knee.x, ankle.y - knee.y, ankle.z - knee.z];
  const length = Math.hypot(...a) * Math.hypot(...b);
  if (!length) return null;
  const cosine = a.reduce((sum, value, i) => sum + value * b[i], 0) / length;
  return Math.acos(Math.max(-1, Math.min(1, cosine))) * 180 / Math.PI;
}

export function createSquatCounter() {
  let reps = 0;
  let phase = 'waiting';
  let angle = null;
  let lastSeen = 0;
  let bottomSince = null;
  let started = 0;

  function resetTracking() {
    phase = 'waiting';
    angle = null;
    bottomSince = null;
    started = 0;
  }

  return {
    reset() {
      reps = 0;
      lastSeen = 0;
      resetTracking();
    },
    update(points, now) {
      const candidates = SIDES.map((indices) => {
        const joints = indices.map((i) => points?.[i]);
        if (joints.some((joint) => !joint)) return null;
        const confidence = Math.min(...joints.map((joint) => joint.visibility ?? 1));
        return confidence >= 0.6 ? { confidence, angle: kneeAngle(...joints) } : null;
      }).filter((side) => side && side.angle !== null);
      if (!candidates.length) {
        if (now - lastSeen > 500) resetTracking();
        return { reps, phase, feedback: 'Step back so your hips, knees and ankles are visible.' };
      }
      const best = candidates.reduce((a, b) => a.confidence >= b.confidence ? a : b);
      const elapsed = Math.max(0, now - lastSeen);
      if (elapsed > 500) resetTracking();
      lastSeen = now;
      const blend = angle === null ? 1 : 1 - Math.exp(-elapsed / 90);
      angle = angle === null ? best.angle : angle + (best.angle - angle) * blend;

      if (phase === 'waiting' && angle > 155) phase = 'standing';
      if (phase === 'standing' && angle < 140) {
        phase = 'descending';
        started = now;
      }
      if (phase === 'descending') {
        if (angle < 105) {
          bottomSince ??= now;
          if (now - bottomSince >= 120) phase = 'bottom';
        } else {
          bottomSince = null;
        }
        if (angle > 155) {
          phase = 'standing';
          bottomSince = null;
        }
      }
      if (phase === 'bottom' && angle > 125) phase = 'rising';
      if (phase === 'rising' && angle > 155) {
        if (now - started >= 500) reps++;
        phase = 'standing';
        bottomSince = null;
      }
      const feedback = {
        waiting: 'Stand tall to begin.',
        standing: 'Ready. Bend and return to standing.',
        descending: 'Move slowly and keep your feet visible.',
        bottom: 'Return to standing when ready.',
        rising: 'Finish standing tall.'
      }[phase];
      return { reps, phase, feedback, angle: Math.round(angle) };
    }
  };
}
