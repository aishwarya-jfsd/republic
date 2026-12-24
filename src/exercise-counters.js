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
  },
  shoulderPress: {
    sides: [
      { name: 'left', indices: [23, 11, 13, 15], parts: ['hip', 'shoulder', 'elbow', 'wrist'] },
      { name: 'right', indices: [24, 12, 14, 16], parts: ['hip', 'shoulder', 'elbow', 'wrist'] }
    ],
    measure(joints) {
      return {
        angle: kneeAngle(joints[0], joints[1], joints[2]),
        straightArm: kneeAngle(joints[1], joints[2], joints[3])
      };
    },
    direction: 'press',
    start: 85,
    low: 145,
    return: 95,
    minimumMs: 450,
    position: 'Front view. Keep one hip, shoulder, elbow and wrist visible.'
  },
  jumpingJacks: {
    position: 'Front view. Keep both wrists, shoulders and ankles in frame.'
  },
  lunges: {
    sides: [
      { name: 'left', indices: [23, 25, 27], parts: ['hip', 'knee', 'ankle'] },
      { name: 'right', indices: [24, 26, 28], parts: ['hip', 'knee', 'ankle'] }
    ],
    start: 150,
    low: 100,
    return: 150,
    minimumMs: 400,
    position: 'Side view. Keep one hip, knee and ankle visible.'
  },
  calfRaises: {
    position: 'Trainer demo only.'
  },
  legRaises: {
    position: 'Trainer demo only.'
  },
  crunches: {
    sides: [
      { name: 'left', indices: [11, 23, 25], parts: ['shoulder', 'hip', 'knee'] },
      { name: 'right', indices: [12, 24, 26], parts: ['shoulder', 'hip', 'knee'] }
    ],
    start: 150,
    low: 95,
    return: 150,
    minimumMs: 350,
    position: 'Side view. Keep one shoulder, hip and knee visible.'
  },
  pushUps: {
    sides: [
      { name: 'left', indices: [11, 13, 15], parts: ['shoulder', 'elbow', 'wrist'] },
      { name: 'right', indices: [12, 14, 16], parts: ['shoulder', 'elbow', 'wrist'] }
    ],
    start: 150,
    low: 85,
    return: 150,
    minimumMs: 350,
    position: 'Side view. Keep one shoulder, elbow and wrist visible.'
  },
  burpees: {
    position: 'Trainer demo only.'
  },
  plank: {
    hold: true,
    position: 'Side view. Keep one shoulder, hip and ankle visible.'
  },
  shoulderStretch: {
    hold: true,
    position: 'Front view. Keep both shoulders and one wrist visible.'
  },
  hamstringStretch: {
    hold: true,
    position: 'Side view. Keep one hip, knee, ankle and wrist visible.'
  }
};

export const EXERCISE_INFO = {
  squat: { label: 'Squats', camera: 'Side view. Keep one hip, knee and ankle visible.', demoOnly: false },
  bicepCurls: { label: 'Bicep curls', camera: 'Front view. Keep one shoulder, elbow and wrist visible.', demoOnly: false },
  shoulderPress: { label: 'Shoulder press', camera: 'Front view. Keep one hip, shoulder, elbow and wrist visible.', demoOnly: false },
  jumpingJacks: { label: 'Jumping jacks', camera: 'Front view. Keep both wrists, shoulders and ankles in frame.', demoOnly: false },
  lunges: { label: 'Lunges', camera: 'Side view. Keep one hip, knee and ankle visible.', demoOnly: false },
  calfRaises: { label: 'Calf raises', camera: 'A side view shows the trainer demo.', demoOnly: true },
  legRaises: { label: 'Leg raises', camera: 'A side view shows the trainer demo.', demoOnly: true },
  crunches: { label: 'Crunches', camera: 'Side view. Keep one shoulder, hip and knee visible.', demoOnly: false },
  pushUps: { label: 'Push-ups', camera: 'Side view. Keep one shoulder, elbow and wrist visible.', demoOnly: false },
  burpees: { label: 'Burpees', camera: 'A side view shows the trainer demo.', demoOnly: true },
  plank: { label: 'Plank', camera: 'Side view. Keep one shoulder, hip and ankle visible.', demoOnly: false, mode: 'hold' },
  shoulderStretch: { label: 'Shoulder stretch', camera: 'Front view. Keep both shoulders and one wrist visible.', demoOnly: false, mode: 'hold' },
  hamstringStretch: { label: 'Hamstring stretch', camera: 'Side view. Keep one hip, knee, ankle and wrist visible.', demoOnly: false, mode: 'hold' }
};

export function createExerciseCounter(name) {
  if (EXERCISE_INFO[name]?.demoOnly) return null;
  if (DEFINITIONS[name]?.hold) return createHoldCounter(name);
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
  if (name === 'jumpingJacks') return createJumpingJackCounter();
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
        const measured = missing.length ? null : definition.measure
          ? definition.measure(joints) : { angle: kneeAngle(...joints) };
        return { ...side, sideIndex, joints, missing, confidence, ...measured };
      });
      const valid = sides.filter((side) => Number.isFinite(side.angle)
        && (definition.direction !== 'press' || side.straightArm >= 130));
      if (!valid.length) {
        if (now - lastSeen > 500) resetTracking();
        const best = sides.reduce((a, b) => a.missing.length <= b.missing.length ? a : b);
        return {
          count,
          phase,
          feedback: best.missing.length
            ? 'Keep your ' + best.name + ' ' + best.missing.join(', ') + ' in view.'
            : definition.direction === 'press' && Number.isFinite(best.angle)
              ? 'Extend your elbow to track the press.'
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

      const isPress = definition.direction === 'press';
      if (phase === 'waiting' && (isPress ? angle < definition.start : angle > definition.start)) phase = 'ready';
      if (phase === 'ready' && (isPress ? angle > definition.return + 15 : angle < definition.low + 15)) {
        phase = 'moving';
        started = now;
      }
      if (phase === 'moving') {
        if (isPress ? angle >= definition.low : angle <= definition.low) {
          bottomSince ??= now;
          if (now - bottomSince > 100) phase = 'bottom';
        } else if (isPress ? angle < definition.start : angle > definition.return) {
          phase = 'ready';
          bottomSince = 0;
        } else {
          bottomSince = 0;
        }
      }
      if (phase === 'bottom' && (isPress ? angle < definition.low - 35 : angle > definition.low + 35)) phase = 'returning';
      if (phase === 'returning' && (isPress ? angle <= definition.start : angle >= definition.return)) {
        if (now - started >= definition.minimumMs) count++;
        phase = 'ready';
        bottomSince = 0;
      }
      const feedback = {
        waiting: 'Face the camera and keep one arm in view.',
        ready: definition.direction === 'press'
          ? 'Press overhead, then lower to shoulder height.' : name === 'pushUps'
            ? 'Lower your chest, then press away from the floor.' : 'Curl your hand toward your shoulder, then lower it.',
        moving: definition.direction === 'press' ? 'Press smoothly overhead.' : name === 'pushUps' ? 'Lower with control.' : 'Curl smoothly.',
        bottom: name === 'pushUps' ? 'Press away from the floor.' : 'Lower your arm with control.',
        returning: definition.direction === 'press'
          ? 'Finish overhead with your elbow extended.' : name === 'pushUps'
            ? 'Finish with your elbow extended.' : 'Finish with your arm extended.'
      }[phase];
      return { count, phase, feedback, angle: Math.round(angle), side: best.name };
    }
  };
}

function createHoldCounter(name) {
  let seconds = 0;
  let lastNow = null;
  return {
    reset() { seconds = 0; lastNow = null; },
    update(world, now, image = world) {
      const visible = (indices) => indices.every((index) => {
        const joint = world?.[index];
        const point = image?.[index];
        return joint && [joint.x, joint.y, joint.z].every(Number.isFinite) && point
          && Number.isFinite(point.x) && Number.isFinite(point.y) && point.x >= 0 && point.x <= 1
          && point.y >= 0 && point.y <= 1 && (point.visibility ?? joint.visibility ?? 1) >= 0.5;
      });
      const missing = name === 'plank' ? !visible([11, 23, 27])
        : name === 'shoulderStretch' ? !visible([11, 12, 15, 16])
          : !([[11, 23, 25, 27, 15], [12, 24, 26, 28, 16]].some(visible));
      if (missing) {
        lastNow = null;
        const message = name === 'plank' ? 'Keep one shoulder, hip and ankle in view.'
          : name === 'shoulderStretch' ? 'Keep both shoulders and a wrist in view.'
            : 'Keep one hip, knee, ankle and wrist in view.';
        return { count: 0, holdSeconds: seconds, feedback: message };
      }
      let ready;
      let alignedAngle;
      if (name === 'plank') {
        alignedAngle = kneeAngle(world[11], world[23], world[27]);
        ready = alignedAngle >= 155;
      } else if (name === 'shoulderStretch') {
        ready = [[15, 12], [16, 11]].some(([wrist, shoulder]) =>
          Math.hypot(image[wrist].x - image[shoulder].x, image[wrist].y - image[shoulder].y) < 0.18);
      } else {
        ready = [[11, 23, 25, 27, 15], [12, 24, 26, 28, 16]].some(([shoulder, hip, knee, ankle, wrist]) =>
          kneeAngle(world[hip], world[knee], world[ankle]) > 150
          && Math.hypot(image[wrist].x - image[ankle].x, image[wrist].y - image[ankle].y) < 0.23);
      }
      if (ready) {
        if (lastNow !== null) seconds += Math.min(0.3, Math.max(0, now - lastNow) / 1000);
        lastNow = now;
        return { count: 0, holdSeconds: Math.floor(seconds), angle: Number.isFinite(alignedAngle) ? Math.round(alignedAngle) : undefined, feedback: name === 'plank'
          ? 'Hold steady. Keep your shoulder, hip and ankle aligned.' : name === 'shoulderStretch'
            ? 'Hold the arm gently across your chest.' : 'Hold the reach with your knee extended.' };
      }
      lastNow = null;
      return { count: 0, holdSeconds: Math.floor(seconds), angle: Number.isFinite(alignedAngle) ? Math.round(alignedAngle) : undefined, feedback: name === 'plank'
        ? 'Line up your shoulder, hip and ankle to start the hold.' : name === 'shoulderStretch'
          ? 'Bring one arm across your chest to start the hold.' : 'Reach toward your ankle with your knee extended.' };
    }
  };
}

function createJumpingJackCounter() {
  let count = 0;
  let open = false;
  return {
    reset() { count = 0; open = false; },
    update(world, now, image = world) {
      const required = [11, 12, 15, 16, 27, 28];
      const missing = required.filter((index) => {
        const p = image?.[index];
        return !world?.[index] || !p || !Number.isFinite(p.x) || !Number.isFinite(p.y)
          || p.x < 0 || p.x > 1 || p.y < 0 || p.y > 1 || (p.visibility ?? 1) < 0.5;
      });
      if (missing.length) return { count, phase: open ? 'open' : 'waiting', feedback: 'Keep both wrists, shoulders and ankles visible.' };
      const armsUp = image[15].y < image[11].y - 0.04 && image[16].y < image[12].y - 0.04;
      const legSpread = Math.abs(image[27].x - image[28].x);
      const isOpen = armsUp && legSpread > 0.28;
      const isClosed = image[15].y > image[11].y && image[16].y > image[12].y && legSpread < 0.24;
      if (isOpen) open = true;
      if (open && isClosed) { count++; open = false; }
      return {
        count,
        phase: open ? 'open' : 'ready',
        feedback: open ? 'Bring your arms and feet back together.' : 'Jump out with arms overhead, then return to center.'
      };
    }
  };
}
