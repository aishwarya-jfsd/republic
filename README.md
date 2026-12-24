# REPUBLIC Studio

A browser-based 3D fitness studio built with Vite, Three.js and MediaPipe Pose Landmarker. It includes a trainer squat demonstration, optional webcam rep counting, and a workout timer. There is no backend or database.

## Setup

Use Node.js 20.19+ or 22.12+ as required by Vite.

1. Install dependencies with `npm ci`.
2. Obtain the local trainer asset as described below.
3. Run `npm run dev` and open the local URL printed by Vite.
4. Run `npm test` for the counter and timer tests.
5. Run `npm run build` for a production build. Use `npm run preview` to serve that build.

The dev and build commands copy the MediaPipe WebAssembly runtime from the installed package into `public/mediapipe/`. This generated directory is ignored by Git. The licensed pose model is included in `public/models/`.

## Trainer asset

The trainer GLB is deliberately kept out of Git. Download **Idle standing - Sam 3D Person, Animated** from [Innerscene](https://www.innerscene.com/tools/library/3d-parts/idle-standing-sam-3d-person-animated-1f9f1217), rename it to `trainer.glb`, and place it in `public/local-assets/`. The app uses its `Idle_Standing` clip and rig for the procedural squat demonstration. The source lists [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) under the [library terms](https://www.innerscene.com/tools/library/terms).

Without this local file, the studio still opens and displays a trainer loading error.

## Controls

- **WASD** moves. Enable mouse look or right-drag to rotate the camera. **Esc** releases pointer lock. **R** resets position.
- On touch devices, use the left stick to move and drag the scene to look.
- Select **Start squat demo** to animate the trainer. Select **Stop squat demo** to return to idle.
- Choose Squats, Bicep curls, Shoulder press, Jumping jacks, Lunges, Calf raises, Leg raises, Crunches, Push-ups, Burpees, Plank, Shoulder stretch or Hamstring stretch in Webcam practice. Select the trainer demo button to preview that exercise. Calf raises, Leg raises and Burpees are trainer demo only because webcam rep counting is not reliable. Plank shows elapsed hold seconds when one shoulder, hip and ankle stay aligned in a side view. Shoulder stretch times an arm-across-chest hold from a front view. Hamstring stretch times a reach toward the ankle with a straight knee from a side view. Bicep curls and shoulder press use a front view with one arm visible; jumping jacks need both wrists, shoulders and ankles in frame; lunges use a side view with one hip, knee and ankle visible; crunches use one shoulder, hip and knee from the side; push-ups use one shoulder, elbow and wrist from the side.
- Open **Webcam practice**, then select **Enable webcam**. Allow camera access and keep the hip, knee and ankle of one leg visible from the side. The counter does not check head visibility. Select **Stop webcam** to release the camera.
- Open **Workout timer** to choose a duration, start, pause, finish or reset the timer. The summary and webcam panel share the total squat count. Use **Reset count** in Webcam practice to clear it.
- Desktop controls sit beside the scene. On smaller screens they appear in a scrollable panel below it.

Camera access requires HTTPS or localhost. For mobile testing, Vite can be exposed with `npm run dev -- --host 0.0.0.0`, but webcam access on a phone also needs a secure HTTPS origin. Only expose the dev server on a trusted network.

## Privacy and limitations

Webcam practice defaults to a black preview with detected skeleton lines and the rep count. Enable **Show camera video** to view the local video temporarily. Stopping the camera restores the skeleton-only default.

Webcam frames are processed in the browser and are not recorded or uploaded by this app. MediaPipe may send API usage and performance metrics to Google as described in its [privacy notice](https://developers.google.com/edge/mediapipe/solutions/tasks#mediapipe_tasks_privacy_notice). The camera starts only after the user enables it and stops when practice closes or the page is hidden.

Rep counts and feedback are estimates. The demonstration and feedback do not provide medical advice or assess injury risk. Live webcam accuracy, squat appearance and performance on Intel Iris Xe still need device testing.

The counter checks one leg's hip, knee and ankle. MediaPipe itself may need more of the person visible to acquire a pose, particularly when starting with a cropped view.

## Asset and dependency licenses

- Three.js — [MIT](https://github.com/mrdoob/three.js/blob/dev/LICENSE).
- Vite — [MIT](https://github.com/vitejs/vite/blob/main/LICENSE).
- MediaPipe Tasks Vision — [Apache 2.0](https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE). The package license and notice are in `third_party/mediapipe/`.
- Pose Landmarker Lite — Apache 2.0, from the [official model distribution](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task). SHA-256 `59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a`.
- Studio geometry, labels and procedural textures are created in the source. The local trainer's CC0 source is linked above.
