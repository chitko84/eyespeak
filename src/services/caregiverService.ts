import { Logger } from "@/utils/logger";

export interface CommunicationLog {
  id: string;
  timestamp: string;
  text: string;
  mode: string;
}

export interface CaregiverReport {
  patientId: string;
  period: string;
  totalPhrases: number;
  topMode: string;
  recommendations: string[];
}

class CaregiverServiceImpl {
  private readonly HISTORY_KEY = "eye_speak_comm_history";
  private readonly PASSWORD_KEY = "eye_speak_caregiver_pass";

  logCommunication(text: string, mode: string) {
    const history = this.getHistory();
    history.unshift({
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString(),
      text,
      mode
    });
    // Keep last 100 entries
    localStorage.setItem(this.HISTORY_KEY, JSON.stringify(history.slice(0, 100)));
  }

  getHistory(): CommunicationLog[] {
    const saved = localStorage.getItem(this.HISTORY_KEY);
    return saved ? JSON.parse(saved) : [];
  }

  setCaregiverPassword(pass: string) {
    localStorage.setItem(this.PASSWORD_KEY, pass);
  }

  verifyPassword(pass: string): boolean {
    const saved = localStorage.getItem(this.PASSWORD_KEY);
    if (!saved) return true; // No password set means open for now, or we should prompt to set one
    return saved === pass;
  }

  hasPassword(): boolean {
    return !!localStorage.getItem(this.PASSWORD_KEY);
  }

  getStruggleRecommendations(): string[] {
    const history = this.getHistory();
    const modes = history.map(h => h.mode);
    const counts = modes.reduce((acc, m) => {
      acc[m] = (acc[m] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const recs: string[] = [];
    if (counts["keyboard"] > counts["grid"] * 2) {
      recs.push("Patient is using Keyboard mode heavily. Consider larger touch targets if accuracy drops.");
    }
    
    // Low calibration quality check (simulated based on logic)
    const calQuality = localStorage.getItem("eye_speak_last_cal_quality");
    if (calQuality && parseFloat(calQuality) < 0.7) {
      recs.push("Calibration quality is degraded. Recalibration is highly recommended.");
    }

    return recs;
  }

  generateMedicalReport(): CaregiverReport {
    const history = this.getHistory();
    return {
      patientId: "USER_" + Math.random().toString(36).substr(2, 5).toUpperCase(),
      period: "Last usage session",
      totalPhrases: history.length,
      topMode: "Grid", 
      recommendations: this.getStruggleRecommendations()
    };
  }
}

export const CaregiverService = new CaregiverServiceImpl();
