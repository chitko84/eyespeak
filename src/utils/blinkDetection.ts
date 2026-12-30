import { NormalizedLandmark } from "@mediapipe/tasks-vision";
import { AppConfig } from "@/config/AppConfig";
import { Logger } from "@/utils/logger";
import { BlinkEvent, BlinkType } from "@/types";

/**
 * Calculates Euclidean distance between two 3D landmarks.
 */
const calculateDistance = (p1: NormalizedLandmark, p2: NormalizedLandmark) => {
  return Math.sqrt(
    Math.pow(p1.x - p2.x, 2) +
    Math.pow(p1.y - p2.y, 2) +
    (p1.z !== undefined && p2.z !== undefined ? Math.pow(p1.z - p2.z, 2) : 0)
  );
};

/**
 * Computes the Eye Aspect Ratio (EAR).
 * Standard EAR formula: (||p2-p6|| + ||p3-p5||) / (2 * ||p1-p4||)
 * Here using simplified top-bottom / outer-inner from eyeLandmarks utility.
 */
export const calculateEAR = (eye: {
  outer: NormalizedLandmark;
  inner: NormalizedLandmark;
  top: NormalizedLandmark;
  bottom: NormalizedLandmark;
}) => {
  if (!eye) return 1.0;
  const vertical = calculateDistance(eye.top, eye.bottom);
  const horizontal = calculateDistance(eye.outer, eye.inner);
  
  if (horizontal === 0) return 1.0;
  return vertical / horizontal;
};

/**
 * State for classifying blinks (tracking timing of last blinks)
 */
let lastBlinkEndTime = 0;
let pendingSingleBlink: BlinkEvent | null = null;

/**
 * Detects if a blink occurred based on EAR history.
 * EAR history should be a list of EAR values from recent frames.
 * Returns a BlinkEvent if a blink was just completed, otherwise null.
 */
export const detectBlink = (earHistory: number[]): BlinkEvent | null => {
  const threshold = AppConfig.vision.earThreshold;
  const minFrames = AppConfig.vision.blinkMinDuration;
  
  if (earHistory.length < minFrames) return null;

  // Check if we are currently in a blink state (last frame below threshold)
  const isCurrentlyBlinking = earHistory[earHistory.length - 1] < threshold;
  const wasPreviouslyBlinking = earHistory[earHistory.length - 2] < threshold;

  // Detect blink end (rising edge)
  if (!isCurrentlyBlinking && wasPreviouslyBlinking) {
    // Count how many frames the blink lasted
    let durationFrames = 0;
    for (let i = earHistory.length - 2; i >= 0; i--) {
      if (earHistory[i] < threshold) {
        durationFrames++;
      } else {
        break;
      }
    }

    if (durationFrames >= minFrames) {
      const durationMs = (durationFrames * 1000) / AppConfig.vision.frameRate;
      const now = Date.now();
      
      let type: BlinkType = "single";
      if (durationMs >= AppConfig.vision.longBlinkThreshold) {
        type = "long";
      } else if (now - lastBlinkEndTime < AppConfig.vision.doubleBlinkMaxWindow) {
        type = "double";
      }

      const event: BlinkEvent = {
        timestamp: now,
        duration: durationMs,
        type: type
      };

      Logger.logInfo("BlinkDetection", `Detected ${type} blink`, { durationMs });
      
      lastBlinkEndTime = now;
      return event;
    }
  }

  return null;
};

/**
 * Placeholder for EAR confidence scoring logic.
 * Higher distance between top/bottom landmarks when open = higher confidence.
 */
export const getBlinkConfidence = (ear: number): number => {
  // Simple heuristic: if EAR is extremely high or low, it might be an outlier
  if (ear > 0.5 || ear < 0.05) return 0.5;
  return 1.0;
};

// Unit Test Placeholders (for future implementation)
// describe("BlinkDetection", () => {
//   test("should detect single blink", () => { ... });
//   test("should classify long blink", () => { ... });
// });
