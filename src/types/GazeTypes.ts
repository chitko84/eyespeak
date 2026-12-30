/**
 * Types related to gaze tracking and coordinate mapping.
 */

export interface GazePoint {
  x: number;
  y: number;
  timestamp: number;
}

export interface CalibrationPoint {
  index: number;
  expectedX: number;
  expectedY: number;
  recordedGazePoints: GazePoint[];
}

export interface GazeZone {
  id: string;
  bounds: {
    top: number;
    left: number;
    bottom: number;
    right: number;
  };
  label: string;
  action: () => void;
}
