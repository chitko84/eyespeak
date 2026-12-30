import { Logger } from "@/utils/logger";
import { UserProfileService } from "./profileService";

export interface PrivacyStats {
  dataSize: string;
  lastCleared: string;
}

class PrivacyManagerImpl {
  private readonly LAST_CLEARED_KEY = "eye_speak_last_cleared";

  clearAllData() {
    Logger.logInfo("PrivacyManager", "Clearing all user data...");
    
    // List of keys to preserve if any (maybe just the 11labs key if user wants?)
    // But request says "Clear all user data"
    
    localStorage.clear();
    sessionStorage.clear();
    
    // Reset last cleared date
    localStorage.setItem(this.LAST_CLEARED_KEY, new Date().toISOString());
    
    Logger.logInfo("PrivacyManager", "All data cleared successfully");
    window.location.reload(); // Reload to reset state
  }

  exportData(): void {
    const data: Record<string, string> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) {
        data[key] = localStorage.getItem(key) || "";
      }
    }

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `eyespeak-data-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    Logger.logInfo("PrivacyManager", "Data exported successfully");
  }

  async importData(file: File): Promise<void> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target?.result as string);
          localStorage.clear();
          Object.entries(data).forEach(([key, value]) => {
            localStorage.setItem(key, value as string);
          });
          Logger.logInfo("PrivacyManager", "Data imported successfully");
          window.location.reload();
          resolve();
        } catch (err) {
          Logger.logError("PrivacyManager", "Failed to import data: " + err);
          reject(err);
        }
      };
      reader.onerror = reject;
      reader.readAsText(file);
    });
  }

  getStats(): PrivacyStats {
    let totalSize = 0;
    for (const key in localStorage) {
      if (Object.prototype.hasOwnProperty.call(localStorage, key)) {
        totalSize += (localStorage[key].length + key.length) * 2;
      }
    }
    
    const sizeStr = totalSize < 1024 
      ? `${totalSize} B` 
      : totalSize < 1024 * 1024 
        ? `${(totalSize / 1024).toFixed(2)} KB` 
        : `${(totalSize / (1024 * 1024)).toFixed(2)} MB`;

    return {
      dataSize: sizeStr,
      lastCleared: localStorage.getItem(this.LAST_CLEARED_KEY) || "Never"
    };
  }

  generatePrivacyReport(): string {
    return `
# EyeSpeak Privacy Report
Generated on: ${new Date().toLocaleString()}

## What data we store locally:
1. **Calibration Data**: X/Y mapping for gaze tracking.
2. **User Profiles**: Names and preferences.
3. **Communication History**: Log of phrases spoken for your reference.
4. **Settings**: Voice, theme, and language preferences.
5. **API Keys**: Only if you provide them for premium features (ElevenLabs).

## Where is your data?
All data is stored strictly on this device (LocalStorage). 
No data is sent to our servers unless you explicitly enable Cloud Sync or third-party AI services.
    `.trim();
  }
}

export const PrivacyManager = new PrivacyManagerImpl();
