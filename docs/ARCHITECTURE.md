# EyeSpeak Architecture

## Tech Stack
- **Framework**: React 19 (Vite)
- **Styling**: Tailwind CSS
- **Motion**: motion/react (for feedback and transitions)
- **Intelligence**: Gemini API (for predictive text)
- **Vision Engine**: MediaPipe Face Landmarker (Client-side WASM)

## Data Flow
1. **Input**: User's face stream from front camera.
2. **Processing**: MediaPipe extracts 478 3D face landmarks in real-time.
3. **Detection Layer**: Custom logic calculates:
   - **Eye Aspect Ratio (EAR)** for blink detection.
   - **Iris Tracking** for screen-mapping gaze coordinates.
4. **Interaction Layer**: Coordinates translated into UI "Hover" states or "Selection" triggers.
5. **Output**: Text displayed on screen and spoken via Web Speech API.

## Component Hierarchy
- `App`: Main container and state manager.
- `VisionProvider`: Context provider for camera and landmark data.
- `CalibrationScreen`: Initial setup for gaze tracking.
- `CommunicationGrid`: The interactive board of words/phrases.
- `PredictiveBar`: Gemini-powered word suggestions.
- `StatusOverlay`: Feedback on sensor tracking quality.
