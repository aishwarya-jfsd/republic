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

export function createSkeletonView(canvas) {
  const ctx = canvas.getContext('2d');
  function clear() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  clear();
  return {
    clear,
    draw(landmarks, videoWidth, videoHeight) {
      if (videoWidth > 0 && videoHeight > 0) {
        const height = Math.max(1, Math.round(canvas.width * videoHeight / videoWidth));
        if (canvas.height !== height) canvas.height = height;
      }
      clear();
      ctx.strokeStyle = '#edc574';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const [a, b] of skeletonSegments(landmarks)) {
        // Mirror the preview to match the optional selfie video.
        ctx.moveTo((1 - a.x) * canvas.width, a.y * canvas.height);
        ctx.lineTo((1 - b.x) * canvas.width, b.y * canvas.height);
      }
      ctx.stroke();
    }
  };
}
