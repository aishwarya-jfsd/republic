# REPUBLIC Studio

A browser based 3D fitness studio built with Vite, vanilla JavaScript, Three.js and MediaPipe Pose Landmarker.

## Features

- Walk through a black and gold 3D gym with strength, cardio, flexibility, reception and personal training areas.
- Use third person WASD and mouse controls, with touch controls on mobile.
- Choose from 13 exercises. Squat is the only trainer demo currently available; other trainer demos say “Demo coming soon.”
- Practice with a privacy first webcam skeleton preview, rep estimates and timed holds.
- Track workout time and see a completion summary.

## Screenshot

![REPUBLIC Studio screenshot](docs/screenshot.png)

## Run locally

Use Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. Camera access requires localhost or HTTPS.

```sh
npm test
npm run build
```

## GitHub Pages

The production build uses the `/republic/` base path. GitHub Actions builds, tests and deploys the site to Pages when changes reach `main`. In the repository, open **Settings → Pages** and choose **GitHub Actions** as the build and deployment source.

## Webcam testing status

I tested Squat and Bicep curl rep counting with a live webcam. All other exercises remain untested. The webcam preview defaults to gold skeleton lines on black; video is only shown if you enable it. The app does not save or upload webcam frames. MediaPipe may send usage and performance metrics to Google as described in its [privacy notice](https://developers.google.com/edge/mediapipe/solutions/tasks#mediapipe_tasks_privacy_notice).

The automated test suite covers counter logic with synthetic landmarks, timer behavior and skeleton preview drawing. It does not verify live camera accuracy, exercise form, trainer appearance, mobile layout or performance on Intel Iris Xe. Movement feedback is an estimate, not medical advice.

## Built with

This project was built with help from AI coding tools.

## Assets and licenses

- Three.js: [MIT](https://github.com/mrdoob/three.js/blob/dev/LICENSE).
- Vite: [MIT](https://github.com/vitejs/vite/blob/main/LICENSE).
- MediaPipe Tasks Vision: [Apache 2.0](https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE). Its package notices are in `third_party/mediapipe/`.
- Pose Landmarker Lite: Apache 2.0, from the [official model distribution](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task).
- The local trainer asset is CC0. It is the [Idle standing Sam 3D Person](https://www.innerscene.com/tools/library/3d-parts/idle-standing-sam-3d-person-animated-1f9f1217) from Innerscene, under its [library terms](https://www.innerscene.com/tools/library/terms). The model file is excluded from Git.
