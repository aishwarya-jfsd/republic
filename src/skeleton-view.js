const CONNECTIONS = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [27, 29], [29, 31], [27, 31],
  [24, 26], [26, 28], [28, 30], [30, 32], [28, 32]
];

export function skeletonSegments(landmarks) {
  if (!landmarks) return [];
  function visible(point) {
    return point && Number.isFinite(point.x) && Number.isFinite(point.y)
      && point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1
      && (point.visibility ?? 1) >= 0.5;
  }
  return CONNECTIONS.flatMap(([a, b]) =>
    visible(landmarks[a]) && visible(landmarks[b]) ? [[landmarks[a], landmarks[b]]] : []
  );
}

function lowPass(previous, value, cutoff, dt) {
  const tau = 1 / (2 * Math.PI * cutoff);
  const alpha = 1 / (1 + tau / dt);
  return previous + alpha * (value - previous);
}

export function createOneEuroFilter({ minCutoff = 1.4, beta = 0.025, derivativeCutoff = 1 } = {}) {
  let previousTime = null;
  let previousRawX;
  let previousRawY;
  let filteredX;
  let filteredY;
  let filteredDx = 0;
  let filteredDy = 0;
  return {
    reset() {
      previousTime = null;
      previousRawX = previousRawY = filteredX = filteredY = undefined;
      filteredDx = filteredDy = 0;
    },
    filter(point, timestamp) {
      if (previousTime === null || timestamp <= previousTime) {
        previousTime = timestamp;
        previousRawX = filteredX = point.x;
        previousRawY = filteredY = point.y;
        return { ...point };
      }
      const dt = Math.min((timestamp - previousTime) / 1000, 0.1);
      const rawDx = (point.x - previousRawX) / dt;
      const rawDy = (point.y - previousRawY) / dt;
      filteredDx = lowPass(filteredDx, rawDx, derivativeCutoff, dt);
      filteredDy = lowPass(filteredDy, rawDy, derivativeCutoff, dt);
      filteredX = lowPass(filteredX, point.x, minCutoff + beta * Math.abs(filteredDx), dt);
      filteredY = lowPass(filteredY, point.y, minCutoff + beta * Math.abs(filteredDy), dt);
      previousRawX = point.x;
      previousRawY = point.y;
      previousTime = timestamp;
      return { ...point, x: filteredX, y: filteredY };
    }
  };
}

export function createSkeletonView(canvas) {
  const ctx = canvas.getContext('2d');
  const filters = [];
  const oneEuro = createOneEuroFilter();
  function paintBackground() {
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.strokeStyle = 'rgba(211, 164, 78, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= canvas.width; x += 20) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, canvas.height);
    }
    for (let y = 0; y <= canvas.height; y += 20) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(canvas.width, y + 0.5);
    }
    ctx.stroke();
    ctx.restore();
  }
  paintBackground();
  function clear() {
    filters.length = 0;
    oneEuro.reset();
    paintBackground();
  }
  return {
    clear,
    draw(landmarks, videoWidth, videoHeight, timestamp = performance.now()) {
      if (videoWidth > 0 && videoHeight > 0) {
        const height = Math.max(1, Math.round(canvas.width * videoHeight / videoWidth));
        if (canvas.height !== height) canvas.height = height;
      }
      paintBackground();
      const smoothed = landmarks?.map((point, index) => {
        if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)
          || point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1
          || (point.visibility ?? 1) < 0.5) {
          filters[index]?.reset();
          filters[index] = undefined;
          return point;
        }
        filters[index] ??= createOneEuroFilter();
        return filters[index].filter(point, timestamp);
      });
      const segments = skeletonSegments(smoothed);
      if (!segments.length) return;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.beginPath();
      const joints = new Set();
      for (const [a, b] of segments) {
        // Mirror the preview to match the optional selfie video.
        ctx.moveTo((1 - a.x) * canvas.width, a.y * canvas.height);
        ctx.lineTo((1 - b.x) * canvas.width, b.y * canvas.height);
        joints.add(a);
        joints.add(b);
      }
      ctx.strokeStyle = 'rgba(211, 164, 78, 0.45)';
      ctx.lineWidth = 6;
      ctx.shadowColor = '#d3a44e';
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#edc574';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffe3a0';
      ctx.shadowColor = '#ffc45f';
      ctx.shadowBlur = 10;
      for (const joint of joints) {
        ctx.beginPath();
        ctx.arc((1 - joint.x) * canvas.width, joint.y * canvas.height, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  };
}
