# REPUBLIC progress

## Completed
- Phase 1 studio, trainer, touch controls and adaptive rendering.
- Squat demonstration with start/stop button and procedural rig posing.
- Opt-in MediaPipe Pose Landmarker Lite webcam practice, squat counting and simple feedback.
- Workout timer with pause, resume, finish, reset and completion summary. The summary counts reps recorded while the timer runs.
- README setup, controls, privacy and asset licenses.
- Builds passed for each step. Counter and clock unit tests passed.
- Moved controls and summaries outside the 3D viewport and shared the rep count between webcam and summary. Stopping the camera preserves the count until Reset count.
- Shared-count tests, the full unit suite and the build passed.
- Squat tracking now accepts one visible hip, knee and ankle and names missing joints in feedback. Tests cover either leg and out-of-frame joints.
- Webcam practice defaults to a black skeleton preview. Video is shown only after opting in, and stopping the camera restores privacy mode. The app does not save or upload frames.
- The skeleton preview uses gold lines, glowing joints, a subtle grid and a larger rep counter. Face landmarks remain hidden.
- Added Bicep curls to the exercise selector with a trainer demo, one-arm webcam rep counting and front-view guidance. Build and 14 tests passed.
- Added Shoulder press with a trainer demo, one-arm webcam rep counting, elbow extension feedback and front-view guidance. Build and 15 tests passed.
- Added Jumping jacks with a trainer demo, full open-and-close webcam counting and front-view guidance. Build and 16 tests passed.
- Added Lunges with a trainer demo, one-leg webcam rep counting and side-view guidance. Build and 17 tests passed.
- Added Calf raises with a trainer demo and an on-screen demo-only notice because reliable webcam counting is not available. Build and 18 tests passed.
- Added Leg raises with a trainer demo and an on-screen demo-only notice because floor-pose landmarks are often occluded. Build and 19 tests passed.
- Added Crunches with a trainer demo, one-side webcam rep counting and side-view guidance. Build and 20 tests passed.
- Added Push-ups with a trainer demo, one-arm webcam rep counting and side-view guidance. Build and 21 tests passed.
- Added Burpees with a trainer demo and an on-screen demo-only notice because its floor transitions are not reliably countable. Build and 22 tests passed.
- Added Plank with a trainer demo, webcam alignment hold timer and side-view guidance. Build and 23 tests passed.
- Added Shoulder stretch with a trainer demo, arm-across-chest hold timer and front-view guidance. Build and 24 tests passed.
- Added Hamstring stretch with a trainer demo, extended-knee reach timer and side-view guidance. Build and 25 tests passed.

## Untested
- Visual squat form and foot placement on the trainer.
- Live webcam permission, pose detection and real-world rep accuracy.
- Timer and completion screen in a browser.
- Responsive layout and count persistence on actual desktop and mobile devices.
- Performance with webcam inference on Intel Iris Xe.
- No medical assessment is provided.

## Next
- Check live Bicep curls and Shoulder press detection, trainer poses and camera guidance.
- Check live Lunges detection and demo pose.
- Check live Crunches detection and demo pose.
- Check live Push-ups detection and demo pose.
- Check live hold timing and trainer demos for Plank, Shoulder stretch and Hamstring stretch.
- All requested exercises are implemented; do a full browser and device review.

No backend or database is included. Nothing is pushed.
