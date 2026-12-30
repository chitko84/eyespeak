import { Logger } from "@/utils/logger";

export interface EmergencySettings {
  smsEnabled: boolean;
  alarmEnabled: boolean;
  visualOnly: boolean;
}

class EmergencyServiceImpl {
  private isEmergencyActive = false;
  private onTriggerCallback: ((msg: string) => void) | null = null;

  onTrigger(callback: (msg: string) => void) {
    this.onTriggerCallback = callback;
  }

  async trigger(message: string = "EMERGENCY: Assistance needed!") {
    if (this.isEmergencyActive) return;
    this.isEmergencyActive = true;
    
    Logger.logInfo("EmergencyService", `Emergency triggered: ${message}`);
    
    // Play alarm sound if enabled (using browser's Audio context since we might not have a file)
    this.playAlarm();

    // Trigger demo alert (logs to server console)
    try {
      await fetch("/api/emergency", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message })
      });
      Logger.logInfo("EmergencyService", "Demo emergency notification sent to server.");
    } catch (e) {
      Logger.logError("EmergencyService", "Demo alert failed: " + e);
    }

    if (this.onTriggerCallback) {
      this.onTriggerCallback(message);
    }
  }

  resolve() {
    this.isEmergencyActive = false;
    Logger.logInfo("EmergencyService", "Emergency resolved");
    this.stopAlarm();
  }

  private alarmInterval: any = null;
  private audioCtx: AudioContext | null = null;

  private playAlarm() {
    if (!this.audioCtx) this.audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    this.alarmInterval = setInterval(() => {
      const osc = this.audioCtx!.createOscillator();
      const gain = this.audioCtx!.createGain();
      
      osc.type = "square";
      osc.frequency.setValueAtTime(880, this.audioCtx!.currentTime);
      osc.frequency.exponentialRampToValueAtTime(440, this.audioCtx!.currentTime + 0.5);
      
      gain.gain.setValueAtTime(0.3, this.audioCtx!.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, this.audioCtx!.currentTime + 0.5);
      
      osc.connect(gain);
      gain.connect(this.audioCtx!.destination);
      
      osc.start();
      osc.stop(this.audioCtx!.currentTime + 0.5);
    }, 1000);
  }

  private stopAlarm() {
    if (this.alarmInterval) {
      clearInterval(this.alarmInterval);
      this.alarmInterval = null;
    }
  }
}

export const EmergencyService = new EmergencyServiceImpl();
