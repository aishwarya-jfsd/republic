import { createSquatCounter, kneeAngle } from './squat-counter.js';

const DEFINITIONS = {
  bicepCurls: {
    sides: [
      { name: 'left', indices: [11, 13, 15], parts: ['shoulder', 'elbow', 'wrist'] },
      { name: 'right', indices: [12, 14, 16], parts: ['shoulder', 'elbow', 'wrist'] }
    ],
    start: 145,
    low: 82,
    return: 145,
    minimumMs: 350,
    position: 'Face the camera with your upper arms visible.'
  }
};

export const EXERCISE_INFO = {
  squat: { label: 'Squats', camera: 'Side view. Keep one hip, knee and ankle visible.', demoOnly: false },
  bicepCurls: { label: 'Bicep curls', camera: 'Front view. Keep one shoulder, elbow and wrist visible.', demoOnly: false }
};

export function createExerciseCounter(name) {
  if (name === 'squat') {
    const squat = createSquatCounter();
    return {
      reset() { squat.reset(); },
      update(world, now, image) {
        const state = squat.update(world, now, image);
        return { ...state, count: state.reps, holdSeconds: 0 };
      }
    };
  }
  const definition = DEFINITIONS[name];
  if (!definition) return null;
  let count = 0;
  let phase = 'waiting';
  let angle = null;
  let activeSide = null;
  let lastSeen = 0;
  let started = 0;
  let bottomSince = null;

  function resetTracking() {
    phase = 'waiting';
    angle = null;
    activeSide = null;
    started = bottomSince = 0;
  }
  return {
    reset() {
      count = 0;
      lastSeen = 0;
      resetTracking();
    },
    update(world, now, image = world) {
      const sides = definition.sides.map((side, sideIndex) => {
        const joints = side.indices.map((index) => world?.[index]);
        const missing = side.indices.flatMap((index, i) => {
          const joint = joints[i];
          const observed = image?.[index];
          const confidence = observed?.visibility ?? joint?.visibility ?? 1;
          const inFrame = observed && Number.isFinite(observed.x) && Number.isFinite(observed.y)
            && (image === world || (observed.x >= 0 && observed.x <= 1 && observed.y >= 0 && observed.y <= 1));
          return joint && [joint.x, joint.y, joint.z].every(Number.isFinite) && inFrame
            && Number.isFinite(confidence) && confidence >= 0.5 ? [] : [side.parts[i]];
        });
        const confidence = side.indices.reduce((min, index) => {
          const p = image?.[index] ?? world?.[index];
          return Math.min(min, p?.visibility ?? 1);
        }, 1);
        return { ...side, sideIndex, joints, missing, confidence, angle: missing.length ? null : kneeAngle(...joints) };
      });
      const valid = sides.filter((side) => side.angle !== null);
      if (!valid.length) {
        if (now - lastSeen > 500) resetTracking();
        const best = sides.reduce((a, b) => a.missing.length <= b.missing.length ? a : b);
        return {
          count,
          phase,
          feedback: best.missing.length
            ? 'Keep your ' + best.name + ' ' + best.missing.join(', ') + ' in view.'
            : definition.position
        };
      }
      let best = valid.reduce((a, b) => a.confidence >= b.confidence ? a : b);
      const current = valid.find((side) => side.sideIndex === activeSide);
      if (current && current.confidence + 0.15 >= best.confidence) best = current;
      const elapsed = now - lastSeen;
      if (elapsed > 500 || (activeSide !== null && activeSide !== best.sideIndex)) resetTracking();
      activeSide = best.sideIndex;
      lastSeen = now;
      angle = angle === null ? best.angle : angle + (best.angle - angle) * (1 - Math.exp(-Math.max(0, elapsed) / 80));

      if (phase === 'waiting' && angle > definition.start) phase = 'ready';
      if (phase === 'ready' && angle < definition.low + 15) {
        phase = 'moving';
        started = now;
      }
      if (phase === 'moving') {
        if (angle <= definition.low) {
          bottomSince ??= now;
          if (now - bottomSince > 100) phase = 'bottom';
        } else if (angle > definition.return) {
          phase = 'ready';
          bottomSince = 0;
        } else {
          bottomSince = 0;
        }
      }
      if (phase === 'bottom' && angle > definition.low + 35) phase = 'returning';
      if (phase === 'returning' && angle >= definition.return) {
        if (now - started >= definition.minimumMs) count++;
        phase = 'ready';
        bottomSince = 0;
      }
      const feedback = {
        waiting: 'Face the camera and keep one arm in view.',
        ready: 'Curl your hand toward your shoulder, then lower it.',
        moving: 'Curl smoothly.',
        bottom: 'Lower your arm with control.',
        returning: 'Finish with your arm extended.'
      }[phase];
      return { count, phase, feedback, angle: Math.round(angle), side: best.name };
    }
  };
}
