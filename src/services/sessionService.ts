import { Logger } from "@/utils/logger";

interface AppSession {
  lastMode: string;
  currentText: string;
  timestamp: string;
}

class SessionServiceImpl {
  private readonly SESSION_KEY = "eye_speak_last_session";

  saveSession(mode: string, text: string) {
    const session: AppSession = {
      lastMode: mode,
      currentText: text,
      timestamp: new Date().toISOString()
    };
    localStorage.setItem(this.SESSION_KEY, JSON.stringify(session));
  }

  getSavedSession(): AppSession | null {
    const saved = localStorage.getItem(this.SESSION_KEY);
    if (!saved) return null;
    
    const session = JSON.parse(saved) as AppSession;
    // Expire session if older than 1 hour? Optional.
    return session;
  }

  clearSession() {
    localStorage.removeItem(this.SESSION_KEY);
  }
}

export const SessionService = new SessionServiceImpl();
