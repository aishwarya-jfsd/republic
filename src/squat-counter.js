const SIDES = [[23, 25, 27], [24, 26, 28]];
const SIDE_NAMES = ['left', 'right'];
const PART_NAMES = ['hip', 'knee', 'ankle'];

function describeMissing(side, missing) {
  const parts = missing.length === 3
    ? 'hip, knee and ankle'
    : missing.length === 2 ? missing.join(' and ') : missing[0];
  return (side === 0 ? 'Left ' : 'Right ') + parts + ' not visible. Keep one leg in view.';
}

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
  let activeSide = null;

  function resetTracking() {
    phase = 'waiting';
    angle = null;
    bottomSince = null;
    started = 0;
    activeSide = null;
  }

  return {
    reset() {
      reps = 0;
      lastSeen = 0;
      resetTracking();
    },
    update(points, now, imagePoints = points) {
      const legs = SIDES.map((indices, side) => {
        const joints = indices.map((i) => points?.[i]);
        const missing = [];
        const scores = indices.map((index, part) => {
          const joint = joints[part];
          const image = imagePoints?.[index];
          const score = image?.visibility ?? joint?.visibility ?? 1;
          const validWorld = joint && [joint.x, joint.y, joint.z].every(Number.isFinite);
          const inFrame = image && Number.isFinite(image.x) && Number.isFinite(image.y)
            && (imagePoints === points || (image.x >= 0 && image.x <= 1 && image.y >= 0 && image.y <= 1));
          if (!validWorld || !inFrame || !Number.isFinite(score) || score < 0.5) {
            missing.push(PART_NAMES[part]);
            return 0;
          }
          return score;
        });
        const angle = missing.length ? null : kneeAngle(...joints);
        return { side, missing, confidence: Math.min(...scores), angle };
      });
      const candidates = legs.filter((leg) => !leg.missing.length && leg.angle !== null);
      if (!candidates.length) {
        if (now - lastSeen > 500) resetTracking();
        const closest = legs.reduce((a, b) => a.missing.length <= b.missing.length ? a : b);
        const feedback = legs.every((leg) => leg.missing.length === 3)
          ? 'Hip, knee and ankle not visible. Keep one leg in view.'
          : closest.missing.length
          ? describeMissing(closest.side, closest.missing)
          : 'Hip, knee and ankle positions are unclear. Reposition one leg in view.';
        return { reps, phase, feedback };
      }
      let best = candidates.reduce((a, b) => a.confidence >= b.confidence ? a : b);
      const previous = candidates.find((leg) => leg.side === activeSide);
      if (previous && previous.confidence + 0.15 >= best.confidence) best = previous;
      const elapsed = Math.max(0, now - lastSeen);
      if (elapsed > 500 || (activeSide !== null && activeSide !== best.side)) resetTracking();
      activeSide = best.side;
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
        descending: 'Move slowly and keep this leg visible.',
        bottom: 'Return to standing when ready.',
        rising: 'Finish standing tall.'
      }[phase];
      return { reps, phase, feedback, angle: Math.round(angle), side: SIDE_NAMES[best.side] };
    }
  };
}
