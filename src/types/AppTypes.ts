/**
 * General application state and preference types.
 */

export type AppMode = "calibration" | "grid" | "keyboard" | "settings";

export interface UserPreferences {
  dwellTime: number; // in seconds
  voiceSettings: {
    rate: number;
    pitch: number;
    volume: number;
    voiceId?: string;
  };
  highContrast: boolean;
  predictionEnabled: boolean;
}
