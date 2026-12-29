import { createSquatCounter } from './squat-counter.js';
import { createSkeletonView } from './skeleton-view.js';
import { createExerciseCounter, EXERCISE_INFO } from './exercise-counters.js';

export function createPoseCoach(container, reps, trainer) {
  const panel = document.createElement('section');
  panel.className = 'pose-panel';
  panel.innerHTML = `
    <div class="exercise-toolbar">
      <label class="exercise-picker">Exercise
        <select>
          <option value="squat">Squats</option><option value="bicepCurls">Bicep curls</option>
          <option value="shoulderPress">Shoulder press</option><option value="jumpingJacks">Jumping jacks</option>
          <option value="lunges">Lunges</option><option value="calfRaises">Calf raises</option>
          <option value="legRaises">Leg raises</option><option value="crunches">Crunches</option>
          <option value="pushUps">Push-ups</option><option value="burpees">Burpees</option>
          <option value="plank">Plank</option><option value="shoulderStretch">Shoulder stretch</option>
          <option value="hamstringStretch">Hamstring stretch</option>
        </select>
      </label>
    </div>
    <button type="button" class="pose-toggle" aria-expanded="false">Webcam practice</button>
    <div class="pose-content" hidden>
      <p class="exercise-camera"></p>
      <p class="exercise-note" hidden></p>
      <div class="pose-preview">
        <canvas class="pose-skeleton" width="320" height="240" aria-label="Detected skeleton"></canvas>
        <video autoplay playsinline muted hidden></video>
        <div class="pose-count"><span>REPS</span><strong>0</strong></div>
      </div>
      <label class="pose-privacy"><input type="checkbox" autocomplete="off"> Show camera video</label>
      <p class="pose-feedback" role="status">Camera is off.</p>
      <div class="pose-actions">
        <button type="button" class="pose-start">Enable webcam</button>
        <button type="button" class="pose-reset">Reset count</button>
      </div>
      <small>Movement estimates only. Stop if you feel unwell. MediaPipe may send usage metrics to Google.</small>
    </div>
  `;
  container.appendChild(panel);
  const demoButton = container.querySelector('.trainer-demo');
  if (demoButton) panel.querySelector('.exercise-toolbar').appendChild(demoButton);
  const toggle = panel.querySelector('.pose-toggle');
  const content = panel.querySelector('.pose-content');
  const video = panel.querySelector('video');
  const skeleton = panel.querySelector('.pose-skeleton');
  const view = createSkeletonView(skeleton);
  const showVideo = panel.querySelector('.pose-privacy input');
  showVideo.checked = false;
  function updatePreviewMode() {
    video.hidden = !showVideo.checked;
    skeleton.hidden = showVideo.checked;
    if (!showVideo.checked) view.clear();
  }
  updatePreviewMode();
  showVideo.addEventListener('change', updatePreviewMode);
  const start = panel.querySelector('.pose-start');
  const reset = panel.querySelector('.pose-reset');
  const count = panel.querySelector('.pose-count strong');
  const countLabel = panel.querySelector('.pose-count span');
  const feedback = panel.querySelector('.pose-feedback');
  const selector = panel.querySelector('.exercise-picker select');
  const title = panel.querySelector('.pose-toggle');
  const cameraGuide = panel.querySelector('.exercise-camera');
  const exerciseNote = panel.querySelector('.exercise-note');
  let exercise = selector.value;
  let counter = createExerciseCounter(exercise);
  let stream = null;
  let landmarker = null;
  let running = false;
  let generation = 0;
  let frame = 0;
  let lastVideoTime = -1;
  let lastInference = 0;
  let lastReps = 0;

  function stop() {
    generation++;
    running = false;
    cancelAnimationFrame(frame);
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    video.srcObject = null;
    showVideo.checked = false;
    updatePreviewMode();
    landmarker?.close();
    landmarker = null;
    start.textContent = 'Enable webcam';
    start.disabled = false;
    feedback.textContent = 'Camera is off.';
    counter?.reset();
    lastVideoTime = -1;
    lastInference = 0;
    lastReps = 0;
  }

  function loop(now) {
    if (!running || !landmarker) return;
    if (video.readyState >= 2 && video.currentTime !== lastVideoTime && now - lastInference >= 100) {
      lastVideoTime = video.currentTime;
      lastInference = now;
      try {
        const result = landmarker.detectForVideo(video, now);
        if (!showVideo.checked) view.draw(result.landmarks[0], video.videoWidth, video.videoHeight, now);
        if (counter) {
          const state = counter.update(result.worldLandmarks[0], now, result.landmarks[0] ?? null);
          if (state.count > lastReps) reps.add(state.count - lastReps);
          lastReps = state.count;
          if (EXERCISE_INFO[exercise].mode === 'hold') count.textContent = String(state.holdSeconds);
          if (feedback.textContent !== state.feedback) feedback.textContent = state.feedback;
        }
      } catch (error) {
        stop();
        feedback.textContent = 'Pose detection failed. Please try again.';
        console.warn(error);
        return;
      }
    }
    frame = requestAnimationFrame(loop);
  }

  async function enable() {
    if (!navigator.mediaDevices?.getUserMedia) {
      feedback.textContent = 'Webcam requires HTTPS or localhost and a supported browser.';
      return;
    }
    const attempt = ++generation;
    start.disabled = true;
    feedback.textContent = 'Requesting camera permission…';
    try {
      const cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false
      });
      if (attempt !== generation) {
        cameraStream.getTracks().forEach((track) => track.stop());
        return;
      }
      stream = cameraStream;
      video.srcObject = stream;
      await video.play();
      if (attempt !== generation) return;
      feedback.textContent = 'Loading pose detector…';
      const { PoseLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision');
      const base = import.meta.env.BASE_URL;
      const files = await FilesetResolver.forVisionTasks(base + 'mediapipe/wasm');
      const detector = await PoseLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: base + 'models/pose_landmarker_lite.task', delegate: 'CPU' },
        runningMode: 'VIDEO',
        numPoses: 1
      });
      if (attempt !== generation) {
        detector.close();
        return;
      }
      landmarker = detector;
      running = true;
      start.disabled = false;
      start.textContent = 'Stop webcam';
      feedback.textContent = 'Stand in view to begin.';
      frame = requestAnimationFrame(loop);
    } catch (error) {
      if (attempt !== generation) return;
      stop();
      feedback.textContent = error.name === 'NotAllowedError'
        ? 'Camera permission was denied.'
        : 'Could not start the camera or pose detector.';
      console.warn(error);
    }
  }

  toggle.addEventListener('click', () => {
    content.hidden = !content.hidden;
    toggle.setAttribute('aria-expanded', String(!content.hidden));
    if (content.hidden) stop();
  });
  start.addEventListener('click', () => running ? stop() : enable());
  function selectExercise() {
    exercise = selector.value;
    const info = EXERCISE_INFO[exercise];
    title.textContent = info.label + ' · Webcam practice';
    trainer?.setExercise?.(exercise, info.label.toLowerCase());
    counter = createExerciseCounter(exercise);
    if (info.demoOnly && running) stop();
    reps.reset();
    lastReps = 0;
    countLabel.textContent = info.mode === 'hold' ? 'HOLD SEC' : 'REPS';
    count.textContent = '0';
    cameraGuide.textContent = info.camera;
    exerciseNote.hidden = !info.demoOnly;
    exerciseNote.textContent = info.demoOnly ? 'Trainer demo only. Webcam rep counting is not reliable for this movement.' : '';
    feedback.textContent = 'Ready for ' + info.label.toLowerCase() + '.';
    trainer?.setDemo(exercise, info.label.toLowerCase());
    start.disabled = info.demoOnly;
    if (!running) start.textContent = info.demoOnly ? 'Demo only' : 'Enable webcam';
  }
  selector.addEventListener('change', selectExercise);
  selectExercise();
  reset.addEventListener('click', () => {
    reps.reset();
  });
  reps.subscribe((value, reset) => {
    count.textContent = String(value);
    if (reset) {
      counter?.reset?.();
      lastReps = 0;
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
  window.addEventListener('pagehide', stop);
  return { stop, getExerciseLabel: () => EXERCISE_INFO[exercise].label };
}
