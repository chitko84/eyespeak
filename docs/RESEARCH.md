# EyeSpeak Research: Gaze & Blink Detection

## MediaPipe Face Landmarker
MediaPipe provides a highly efficient solution for mobile browsers. It outputs 478 landmarks, including the iris and eyelids.

### 1. Blink Detection (EAR)
We will use the **Eye Aspect Ratio** formula:
`EAR = (||p2 - p6|| + ||p3 - p5||) / (2 * ||p1 - p4||)`
Where `p1-p6` are specific landmarks on the upper and lower eyelids. When the ratio drops below a threshold, a blink is recorded.

### 2. Gaze Estimation
Instead of complex eye-model fitting, we track the **Iris Center** relative to the eye socket corners (canthus).
- **Left/Right**: Horizontal iris position.
- **Up/Down**: Vertical iris position.
- **Mapping**: We map these relative positions to screen coordinates using a simple 5-point calibration (Center, Top-Left, Top-Right, Bottom-Left, Bottom-Right).

### 3. Challenges & Mitigations
- **Lighting**: Face Landmarker is robust but needs decent front-lighting.
- **Device Angle**: We recommend a fixed tablet/phone stand for stability.
- **Latency**: We target 30fps landmark detection to minimize lag in selection feedback.
