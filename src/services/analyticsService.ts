import { Logger } from "@/utils/logger";

export interface PhraseLog {
  timestamp: number;
  phrase: string;
  mode: string;
}

export interface ModeLog {
  mode: string;
  durationMs: number;
  timestamp: number;
}

const PHRASE_LOGS_KEY = "eye_speak_phrase_logs";
const MODE_LOGS_KEY = "eye_speak_mode_logs";

class AnalyticsServiceImpl {
  logPhrase(phrase: string, mode: string) {
    const logs = this.getPhraseLogs();
    const newLog: PhraseLog = {
      timestamp: Date.now(),
      phrase,
      mode
    };
    const updated = [newLog, ...logs].slice(0, 500); // Keep last 500
    localStorage.setItem(PHRASE_LOGS_KEY, JSON.stringify(updated));
    Logger.logInfo("AnalyticsService", `Logged phrase: ${phrase} in ${mode}`);
  }

  logEvent(eventName: string, data?: any) {
    Logger.logInfo("AnalyticsService", `Event: ${eventName}`, data);
    // In a real app, this might go to a remote server
    const events = JSON.parse(localStorage.getItem("eye_speak_events") || "[]");
    events.push({ eventName, data, timestamp: Date.now() });
    localStorage.setItem("eye_speak_events", JSON.stringify(events.slice(-1000)));
  }

  logModeTime(mode: string, durationMs: number) {
    const logs = this.getModeLogs();
    const newLog: ModeLog = {
      mode,
      durationMs,
      timestamp: Date.now()
    };
    const updated = [newLog, ...logs].slice(0, 1000); // Keep last 1000
    localStorage.setItem(MODE_LOGS_KEY, JSON.stringify(updated));
  }

  getPhraseLogs(): PhraseLog[] {
    const saved = localStorage.getItem(PHRASE_LOGS_KEY);
    return saved ? JSON.parse(saved) : [];
  }

  getLearnedSuggestions(prefix: string): string[] {
    const logs = this.getPhraseLogs();
    const prefixUpper = prefix.toUpperCase();
    
    // Find phrases that contain words starting with prefix
    const wordCounts: Record<string, number> = {};
    
    logs.forEach(log => {
      const words = log.phrase.toUpperCase().split(/\s+/);
      words.forEach(word => {
        if (word.startsWith(prefixUpper) && word !== prefixUpper) {
          wordCounts[word] = (wordCounts[word] || 0) + 1;
        }
      });
    });

    return Object.entries(wordCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([word]) => word)
      .slice(0, 5);
  }

  getFrequentSentences(): string[] {
    const logs = this.getPhraseLogs();
    const counts: Record<string, number> = {};
    
    logs.forEach(log => {
      // Only consider full sentences (more than 2 words or common short phrases)
      if (log.phrase.split(" ").length >= 2 || log.phrase.length > 5) {
        counts[log.phrase] = (counts[log.phrase] || 0) + 1;
      }
    });

    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([phrase]) => phrase)
      .slice(0, 10);
  }

  getModeLogs(): ModeLog[] {
    const saved = localStorage.getItem(MODE_LOGS_KEY);
    return saved ? JSON.parse(saved) : [];
  }

  getTopPhrases(period: 'day' | 'week'): { phrase: string, count: number }[] {
    const logs = this.getPhraseLogs();
    const now = Date.now();
    const threshold = period === 'day' ? 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
    
    const filtered = logs.filter(l => now - l.timestamp < threshold);
    const counts: Record<string, number> = {};
    
    filtered.forEach(l => {
      counts[l.phrase] = (counts[l.phrase] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([phrase, count]) => ({ phrase, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }

  getModeStats(): { name: string, value: number }[] {
    const logs = this.getModeLogs();
    const totals: Record<string, number> = {};
    
    logs.forEach(l => {
      totals[l.mode] = (totals[l.mode] || 0) + l.durationMs;
    });

    return Object.entries(totals).map(([name, value]) => ({ 
      name: name.charAt(0).toUpperCase() + name.slice(1), 
      value: Math.round(value / 1000 / 60) // minutes
    }));
  }

  exportCSV() {
    const phraseLogs = this.getPhraseLogs();
    if (phraseLogs.length === 0) return;

    let csvContent = "data:text/csv;charset=utf-8,Timestamp,Phrase,Mode\n";
    phraseLogs.forEach(l => {
      const date = new Date(l.timestamp).toISOString();
      const escapedPhrase = `"${l.phrase.replace(/"/g, '""')}"`;
      csvContent += `${date},${escapedPhrase},${l.mode}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `eye_speak_history_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  clearAll() {
    localStorage.removeItem(PHRASE_LOGS_KEY);
    localStorage.removeItem(MODE_LOGS_KEY);
  }
}

export const AnalyticsService = new AnalyticsServiceImpl();
