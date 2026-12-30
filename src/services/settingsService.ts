import { Logger } from "@/utils/logger";

export interface KeyboardSettings {
  quickPhrases: string[];
  learningEnabled: boolean;
  dwellTime: number;
  highContrast: boolean;
  zoomMode: boolean;
  audioFeedback: boolean;
  tutorialCompleted: boolean;
  layout: "qwerty" | "abc";
  keySize: "normal" | "large";
  handedness: "left" | "right" | "center";
  medicalMode: boolean;
  theme: "light" | "dark" | "high-contrast";
  language: string;
  voice: string;
  voiceRate: number;
  voicePitch: number;
  blinkSensitivity: number;
  defaultMode: "grid" | "keyboard";
  cloudSync: boolean;
  localOnly: boolean;
  caregiverEnabled: boolean;
  headTrackingEnabled: boolean;
  trackingPreference: "eye" | "head" | "combined";
  mirrorMode: boolean;
  voiceCommandsEnabled: boolean;
  environmentPreset: "auto" | "room-a" | "room-b";
  useCaseMode: "default" | "bed" | "wheelchair";
  hipaaCompliance: boolean;
  brightnessEnabled: boolean;
}

const SETTINGS_KEY = "eye_speak_global_settings";

const DEFAULT_SETTINGS: KeyboardSettings = {
  quickPhrases: [
    "How are you?",
    "I need some water, please.",
    "Can you help me?",
    "I am feeling tired.",
    "Thank you so much."
  ],
  learningEnabled: true,
  dwellTime: 1200,
  highContrast: false,
  zoomMode: true,
  audioFeedback: true,
  tutorialCompleted: false,
  layout: "qwerty",
  keySize: "normal",
  handedness: "center",
  medicalMode: false,
  theme: "light",
  language: "en-US",
  voice: "default",
  voiceRate: 1.0,
  voicePitch: 1.0,
  blinkSensitivity: 50,
  defaultMode: "grid",
  cloudSync: false,
  localOnly: false,
  caregiverEnabled: false,
  headTrackingEnabled: false,
  trackingPreference: "eye",
  mirrorMode: false,
  voiceCommandsEnabled: false,
  environmentPreset: "auto",
  useCaseMode: "default",
  hipaaCompliance: false,
  brightnessEnabled: true
};

class SettingsServiceImpl {
  getSettings(): KeyboardSettings {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (!saved) return DEFAULT_SETTINGS;
    try {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
    } catch (e) {
      return DEFAULT_SETTINGS;
    }
  }

  saveSettings(settings: Partial<KeyboardSettings>) {
    const current = this.getSettings();
    const updated = { ...current, ...settings };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
    Logger.logInfo("SettingsService", "Settings updated");
  }

  addQuickPhrase(phrase: string) {
    const settings = this.getSettings();
    if (!settings.quickPhrases.includes(phrase)) {
      settings.quickPhrases.push(phrase);
      this.saveSettings(settings);
    }
  }

  removeQuickPhrase(phrase: string) {
    const settings = this.getSettings();
    settings.quickPhrases = settings.quickPhrases.filter(p => p !== phrase);
    this.saveSettings(settings);
  }
}

export const SettingsService = new SettingsServiceImpl();
