import { useState, useCallback, useRef, useEffect } from "react";
import { CalibrationPoint, GazePoint } from "@/types";
import { Logger } from "@/utils/logger";
import { UserProfileService } from "@/services/profileService";

const SAMPLES_PER_POINT = 20;

/**
 * Hook to manage the eye tracking calibration sequence and data mapping.
 */
export function useCalibration() {
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [calibrationData, setCalibrationData] = useState<CalibrationPoint[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [offsets, setOffsets] = useState({ x: 0, y: 0 });
  const [mouseMode, setMouseMode] = useState(false);

  // Calibration mapping constants (min/max of raw gaze)
  const [gazeMap, setGazeMap] = useState(() => {
    const saved = localStorage.getItem("eye_speak_calibration_map");
    return saved ? JSON.parse(saved) : { minX: 0.3, maxX: 0.7, minY: 0.3, maxY: 0.7 };
  });

  // Listener for user changes and initial offsets
  useEffect(() => {
    const user = UserProfileService.getCurrentUser();
    if (user?.calibrationMap) {
      setGazeMap(user.calibrationMap);
    }
    const savedOffsets = localStorage.getItem("eye_speak_offsets");
    if (savedOffsets) {
      setOffsets(JSON.parse(savedOffsets));
    }
  }, []);

  const updateOffsets = useCallback((newOffsets: { x: number, y: number }) => {
    setOffsets(newOffsets);
    localStorage.setItem("eye_speak_offsets", JSON.stringify(newOffsets));
  }, []);

  const startCalibration = useCallback(() => {
    setIsCalibrating(true);
    setCurrentIndex(0);
    setCalibrationData([]);
    setError(null);
    Logger.logInfo("useCalibration", "Calibration session started");
  }, []);

  /**
   * Processes samples for a specific point, filters outliers, and calculates average.
   */
  const processPointSamples = useCallback((pointSamples: GazePoint[]) => {
    if (pointSamples.length === 0) return null;

    // 1. Median filtering to reject extreme outliers
    const sortedX = [...pointSamples].map(p => p.x).sort((a, b) => a - b);
    const sortedY = [...pointSamples].map(p => p.y).sort((a, b) => a - b);
    
    const medianX = sortedX[Math.floor(sortedX.length / 2)];
    const medianY = sortedY[Math.floor(sortedY.length / 2)];

    // 2. Keep only points close to the median (outlier rejection)
    const filteredPoints = pointSamples.filter(p => 
      Math.abs(p.x - medianX) < 0.15 && Math.abs(p.y - medianY) < 0.15
    );

    if (filteredPoints.length < 5) {
      Logger.logError("useCalibration", "Point processing failed: too many outliers rejected.");
      return null;
    }

    // 3. Average remaining for stability
    const avgX = filteredPoints.reduce((sum, p) => sum + p.x, 0) / filteredPoints.length;
    const avgY = filteredPoints.reduce((sum, p) => sum + p.y, 0) / filteredPoints.length;

    return { x: avgX, y: avgY };
  }, []);

  const recordPoint = useCallback((expectedX: number, expectedY: number, rawPoints: GazePoint[]) => {
    const processed = processPointSamples(rawPoints);
    
    if (!processed) {
      setError(`Point ${currentIndex + 1} recording inconsistent. Please keep your eyes steady.`);
      return false;
    }

    const newEntry: CalibrationPoint = {
      index: currentIndex,
      expectedX,
      expectedY,
      recordedGazePoints: [ { x: processed.x, y: processed.y, timestamp: Date.now() } ],
    };

    setCalibrationData(prev => [...prev, newEntry]);
    setCurrentIndex(prev => prev + 1);
    setError(null);
    return true;
  }, [currentIndex, processPointSamples]);

  /**
   * Finalizes calibration and calculates the mapping function.
   */
  const finishCalibration = useCallback(() => {
    setIsCalibrating(false);
    
    if (calibrationData.length < 3) { // Need at least some points
      Logger.logError("useCalibration", "Insufficient calibration data points");
      return;
    }

    // Map raw gaze ratios to screen coordinates using linear mapping of extremes
    const leftPoints = calibrationData.filter(d => d.expectedX < 0.5);
    const rightPoints = calibrationData.filter(d => d.expectedX > 0.5);
    const topPoints = calibrationData.filter(d => d.expectedY < 0.5);
    const bottomPoints = calibrationData.filter(d => d.expectedY > 0.5);

    // Calculate average recorded raw values for edges
    const rawMinX = leftPoints.length > 0 ? leftPoints.reduce((acc, d) => acc + d.recordedGazePoints[0].x, 0) / leftPoints.length : 0.3;
    const rawMaxX = rightPoints.length > 0 ? rightPoints.reduce((acc, d) => acc + d.recordedGazePoints[0].x, 0) / rightPoints.length : 0.7;
    const rawMinY = topPoints.length > 0 ? topPoints.reduce((acc, d) => acc + d.recordedGazePoints[0].y, 0) / topPoints.length : 0.3;
    const rawMaxY = bottomPoints.length > 0 ? bottomPoints.reduce((acc, d) => acc + d.recordedGazePoints[0].y, 0) / bottomPoints.length : 0.7;

    const newMap = { minX: rawMinX, maxX: rawMaxX, minY: rawMinY, maxY: rawMaxY };
    setGazeMap(newMap);
    
    const user = UserProfileService.getCurrentUser();
    if (user) {
      UserProfileService.updateCalibration(user.id, calibrationData, newMap);
    }

    localStorage.setItem("eye_speak_calibration_map", JSON.stringify(newMap));
    Logger.logInfo("useCalibration", "Calibration successfully mapped.", newMap);
  }, [calibrationData]);

  const resetToDefaults = useCallback(() => {
    const defaults = { minX: 0.3, maxX: 0.7, minY: 0.3, maxY: 0.7 };
    setGazeMap(defaults);
    updateOffsets({ x: 0, y: 0 });
    localStorage.removeItem("eye_speak_calibration_map");
    localStorage.removeItem("eye_speak_offsets");
  }, [updateOffsets]);

  /**
   * Maps a raw gaze ratio (0-1) to a calibrated screen coordinate (0-1).
   */
  const mapGaze = useCallback((rawX: number, rawY: number, headPose?: { yaw: number, pitch: number }, settings?: any) => {
    if (mouseMode) return { x: rawX, y: rawY };

    const { minX, maxX, minY, maxY } = gazeMap;
    
    // 1. Normalize based on calibration range
    // We use a relative mapping. If rawX is minX, calibratedX is 0.
    let calibratedX = (rawX - minX) / (maxX - minX);
    let calibratedY = (rawY - minY) / (maxY - minY);

    // 2. Head tracking influence
    if (settings?.headTrackingEnabled && headPose) {
      const headSens = 0.3; // Lower sensitivity for stability
      calibratedX += headPose.yaw * headSens;
      calibratedY += headPose.pitch * headSens;
    }

    // 3. Handedness / Mirroring
    if (settings?.mirrorMode) {
      calibratedX = 1 - calibratedX;
    }

    // 4. Manual Offsets
    calibratedX += offsets.x;
    calibratedY += offsets.y;

    // 5. Final Clamping
    return {
      x: Math.max(0, Math.min(1, calibratedX)),
      y: Math.max(0, Math.min(1, calibratedY))
    };
  }, [gazeMap, mouseMode, offsets]);

  return {
    isCalibrating,
    currentIndex,
    calibrationData,
    error,
    offsets,
    mouseMode,
    setMouseMode,
    updateOffsets,
    startCalibration,
    resetToDefaults,
    recordPoint,
    finishCalibration,
    mapGaze
  };
}
