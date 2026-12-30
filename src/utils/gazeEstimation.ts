import { NormalizedLandmark } from "@mediapipe/tasks-vision";
import { AppConfig } from "@/config/AppConfig";

/**
 * Calculates the gaze ratio for a single eye.
 * Result ranges from 0 (looking far left) to 1 (looking far right).
 */
export const calculateGazeRatio = (
  eye: { inner: NormalizedLandmark; outer: NormalizedLandmark; iris: NormalizedLandmark },
  isLeftEye: boolean
): number => {
  // We use the relative position of the iris between the inner and outer corners.
  // Landmarks in MediaPipe (mirrored):
  // Left eye (screen right): outer is 33, inner is 133. outer.x < inner.x
  // Right eye (screen left): inner is 362, outer is 263. outer.x > inner.x
  
  const width = eye.inner.x - eye.outer.x;
  if (Math.abs(width) < 0.001) return 0.5;
  
  const ratio = (eye.iris.x - eye.outer.x) / width;
  
  // For mirrored video, we need to ensure 0 is left and 1 is right
  // If outer.x < inner.x (Left eye - screen right), then iris moving towards inner corner increases ratio.
  // If outer.x > inner.x (Right eye - screen left), then width is negative, ratio logic holds.
  
  return Math.max(0, Math.min(1, ratio));
};

/**
 * Estimates screen gaze position (0-1 range) based on eye landmarks.
 * Includes vertical tracking and more stable smoothing.
 */
export const estimateGaze = (
  leftEye: { inner: NormalizedLandmark; outer: NormalizedLandmark; iris: NormalizedLandmark; top: NormalizedLandmark; bottom: NormalizedLandmark } | null,
  rightEye: { inner: NormalizedLandmark; outer: NormalizedLandmark; iris: NormalizedLandmark; top: NormalizedLandmark; bottom: NormalizedLandmark } | null,
  previousGaze?: { x: number, y: number }
) => {
  if (!leftEye || !rightEye) return null;

  // Horizontal
  const leftRatioX = calculateGazeRatio(leftEye, true);
  const rightRatioX = calculateGazeRatio(rightEye, false);
  const rawX = (leftRatioX + rightRatioX) / 2;

  // Vertical
  const calculateVerticalRatio = (eye: { top: NormalizedLandmark; bottom: NormalizedLandmark; iris: NormalizedLandmark }) => {
    const height = eye.bottom.y - eye.top.y;
    if (Math.abs(height) < 0.001) return 0.5;
    return (eye.iris.y - eye.top.y) / height;
  };

  const leftRatioY = calculateVerticalRatio(leftEye);
  const rightRatioY = calculateVerticalRatio(rightEye);
  const rawY = (leftRatioY + rightRatioY) / 2;

  // Map the raw ratios (typically 0.3-0.7) to a wider range
  // This is a basic "pseudo-calibration" to make it feel more responsive out of the box
  const normalizedX = (rawX - 0.35) / 0.3; // Center around 0.5 with width 0.3
  const normalizedY = (rawY - 0.4) / 0.2; // Vertical range is usually smaller

  // Apply smoothing if previous state exists
  let finalX = normalizedX;
  let finalY = normalizedY;

  if (previousGaze) {
    const alpha = 1 - AppConfig.vision.smoothingFactor;
    finalX = alpha * normalizedX + (1 - alpha) * previousGaze.x;
    finalY = alpha * normalizedY + (1 - alpha) * previousGaze.y;
  }

  return {
    x: Math.max(0, Math.min(1, finalX)),
    y: Math.max(0, Math.min(1, finalY)),
    raw: { x: rawX, y: rawY }
  };
};
