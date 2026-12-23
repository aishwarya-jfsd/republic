# REPUBLIC progress

## Completed
- Phase 1 studio, trainer, touch controls and adaptive rendering.
- Squat demonstration with start/stop button and procedural rig posing. Build passed.
- Opt-in webcam practice with MediaPipe Pose Landmarker Lite, squat counting and simple feedback. Build and counter unit tests passed.
- MediaPipe runtime is copied from the installed package before development and production builds. The model is stored in `public/models/`.

## Untested
- Visual squat form and foot placement on the trainer.
- Live webcam permission, pose detection and real-world rep accuracy.
- Performance with webcam inference on Intel Iris Xe.
- No medical assessment is provided.

## Next
1. Add a workout timer and completion screen.
2. Write README setup and asset licenses.

No backend or database is included. Nothing is pushed.
