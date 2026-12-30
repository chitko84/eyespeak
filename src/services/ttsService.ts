import { Logger } from "@/utils/logger";
import { SettingsService } from "./settingsService";

import { CaregiverService } from "./caregiverService";

export interface SpeakOptions {
  voiceName?: string;
  rate?: number;
  pitch?: number;
  volume?: number;
  useElevenLabs?: boolean;
}

class TTSServiceImpl {
  private queue: string[] = [];
  private isSpeaking = false;
  private voices: SpeechSynthesisVoice[] = [];
  private recorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];

  constructor() {
    if (typeof window !== "undefined") {
      // Fetch initial voices
      this.refreshVoices();
      window.speechSynthesis.onvoiceschanged = () => this.refreshVoices();
    }
  }

  private refreshVoices() {
    this.voices = window.speechSynthesis.getVoices();
  }

  getVoices(): SpeechSynthesisVoice[] {
    return this.voices;
  }

  getIsSpeaking(): boolean {
    return window.speechSynthesis.speaking;
  }

  async speak(text: string, options: SpeakOptions = {}) {
    if (!text) return;

    // Check for "I love you" override (Legacy Voice Phrase)
    if (text.toLowerCase() === "i love you" || text.toLowerCase() === "i love you.") {
      const recorded = localStorage.getItem("legacy_phrase_iloveyou");
      if (recorded) {
        this.playRecorded(recorded);
        return;
      }
    }

    const settings = SettingsService.getSettings();

    // Log for caregiver monitoring
    CaregiverService.logCommunication(text, options.voiceName || "system");

    // Check if we should use ElevenLabs (Premium)
    if (options.useElevenLabs || localStorage.getItem("use_elevenlabs") === "true") {
      const apiKey = localStorage.getItem("elevenlabs_api_key");
      const voiceId = localStorage.getItem("elevenlabs_voice_id");
      
      if (apiKey && voiceId) {
        try {
          await this.speakElevenLabs(text, apiKey, voiceId);
          return;
        } catch (error) {
          Logger.logError("TTSService", `ElevenLabs failed, falling back to system TTS: ${error}`);
        }
      }
    }

    // Standard Web Speech API
    Logger.logInfo("TTSService", `Queueing speech: "${text}"`);
    
    const utterance = new SpeechSynthesisUtterance(text);
    
    // Configure utterance
    let voice: SpeechSynthesisVoice | undefined;
    const preferredVoiceName = options.voiceName || settings.voice;
    
    if (preferredVoiceName && preferredVoiceName !== "default") {
      voice = this.voices.find(v => v.name === preferredVoiceName);
    }
    
    if (!voice) {
      // Try to find a voice that matches the current setting language
      const lang = settings.language.split("-")[0];
      voice = this.voices.find(v => v.lang.startsWith(lang));
    }
    
    if (voice) utterance.voice = voice;

    utterance.rate = options.rate ?? settings.voiceRate;
    utterance.pitch = options.pitch ?? settings.voicePitch;
    utterance.volume = options.volume ?? 1.0;

    utterance.onstart = () => {
      this.isSpeaking = true;
      Logger.logInfo("TTSService", `Speaking: "${text}"`);
    };

    utterance.onend = () => {
      this.isSpeaking = false;
      this.processQueue();
    };

    utterance.onerror = (event) => {
      this.isSpeaking = false;
      if (event.error !== "interrupted") {
        Logger.logError("TTSService", `Speech error: ${event.error}`);
      }
      this.processQueue();
    };

    window.speechSynthesis.speak(utterance);
  }

  private async speakElevenLabs(text: string, apiKey: string, voiceId: string) {
    Logger.logInfo("TTSService", "Speaking via ElevenLabs...");
    
    const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_monolingual_v1",
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.5,
        },
      }),
    });

    if (!response.ok) throw new Error("ElevenLabs API request failed");

    const audioBlob = await response.blob();
    const audioUrl = URL.createObjectURL(audioBlob);
    const audio = new Audio(audioUrl);
    
    return new Promise((resolve) => {
      audio.onended = resolve;
      audio.play();
    });
  }

  // recording functionality
  async startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.recorder = new MediaRecorder(stream);
      this.recordedChunks = [];

      this.recorder.ondataavailable = (e) => {
        if (e.data.size > 0) this.recordedChunks.push(e.data);
      };

      this.recorder.start();
      Logger.logInfo("TTSService", "Recording started");
    } catch (err) {
      Logger.logError("TTSService", "Failed to start recording");
      throw err;
    }
  }

  async stopRecording(): Promise<string> {
    if (!this.recorder) return "";

    return new Promise((resolve) => {
      this.recorder!.onstop = () => {
        const blob = new Blob(this.recordedChunks, { type: "audio/webm" });
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64 = reader.result as string;
          resolve(base64);
        };
        reader.readAsDataURL(blob);
        
        // Stop all tracks
        this.recorder!.stream.getTracks().forEach(track => track.stop());
        this.recorder = null;
      };
      this.recorder!.stop();
      Logger.logInfo("TTSService", "Recording stopped");
    });
  }

  playRecorded(base64: string) {
    const audio = new Audio(base64);
    audio.play();
  }

  stop() {
    Logger.logInfo("TTSService", "Stopping all speech");
    window.speechSynthesis.cancel();
    this.isSpeaking = false;
    this.queue = [];
  }

  private processQueue() {
    // window.speechSynthesis handles queuing automatically
  }
}

export const TTSService = new TTSServiceImpl();
