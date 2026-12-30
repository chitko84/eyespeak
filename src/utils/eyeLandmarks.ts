import { NormalizedLandmark } from "@mediapipe/tasks-vision";

/**
 * MediaPipe Face Mesh Landmark Indices for Eyes:
 * 
 * LEFT EYE (User's left, usually appears on the right in mirrored video):
 * - Outer Corner: 33
 * - Inner Corner: 133
 * - Top: 159
 * - Bottom: 145
 * - Iris Center: 468
 * 
 * RIGHT EYE (User's right, usually appears on the left in mirrored video):
 * - Outer Corner: 263
 * - Inner Corner: 362
 * - Top: 386
 * - Bottom: 374
 * - Iris Center: 473
 */

/**
 * Extracts all key landmarks for the left eye.
 * @param landmarks - 468 or 478 face landmarks.
 */
export const getLeftEyeLandmarks = (landmarks: NormalizedLandmark[]) => {
  if (!landmarks || landmarks.length < 468) return null;
  // Iris centers start at 468, check if they exist
  if (!landmarks[468]) return null;
  return {
    outer: landmarks[33],
    inner: landmarks[133],
    top: landmarks[159],
    bottom: landmarks[145],
    iris: landmarks[468],
  };
};

/**
 * Extracts all key landmarks for the right eye.
 * @param landmarks - 468 or 478 face landmarks.
 */
export const getRightEyeLandmarks = (landmarks: NormalizedLandmark[]) => {
  if (!landmarks || landmarks.length < 468) return null;
  if (!landmarks[473]) return null;
  return {
    outer: landmarks[263],
    inner: landmarks[362],
    top: landmarks[386],
    bottom: landmarks[374],
    iris: landmarks[473],
  };
};

/**
 * Gets the center point of both irises.
 * Useful for raw gaze direction estimation.
 */
export const getIrisPositions = (landmarks: NormalizedLandmark[]) => {
  if (!landmarks || landmarks.length < 474) return null;
  return {
    left: landmarks[468],
    right: landmarks[473],
  };
};

/**
 * Calculates the inner and outer corners of both eyes.
 * These are used to calculate eye dimensions and normalize gaze position (Gaze Ratio).
 */
export const calculateEyeCorners = (landmarks: NormalizedLandmark[]) => {
  if (!landmarks || landmarks.length < 363) return null;
  return {
    left: {
      outer: landmarks[33],
      inner: landmarks[133],
    },
    right: {
      outer: landmarks[263],
      inner: landmarks[362],
    }
  };
};
