import { Logger } from "@/utils/logger";

export type FavoriteCategory = "Medical" | "Social" | "Family" | "Needs" | "General";

export interface FavoriteSentence {
  id: string;
  text: string;
  category: FavoriteCategory;
  usageCount: number;
  lastUsed: number;
}

export interface HistoryItem {
  id: string;
  text: string;
  timestamp: number;
}

const FAVORITES_KEY = "eye_speak_favorite_sentences";
const HISTORY_KEY = "eye_speak_sentence_history";

class SentenceServiceImpl {
  getFavorites(): FavoriteSentence[] {
    const saved = localStorage.getItem(FAVORITES_KEY);
    if (!saved) return [];
    try {
      return JSON.parse(saved);
    } catch (e) {
      return [];
    }
  }

  saveFavorite(text: string, category: FavoriteCategory = "General") {
    const favorites = this.getFavorites();
    const existing = favorites.find(f => f.text.toLowerCase() === text.toLowerCase());
    
    if (existing) {
      existing.usageCount += 1;
      existing.lastUsed = Date.now();
    } else {
      favorites.push({
        id: Math.random().toString(36).substr(2, 9),
        text,
        category,
        usageCount: 1,
        lastUsed: Date.now()
      });
    }
    
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    Logger.logInfo("SentenceService", "Favorite saved");
  }

  deleteFavorite(id: string) {
    const favorites = this.getFavorites().filter(f => f.id !== id);
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  }

  updateFavorite(id: string, updates: Partial<FavoriteSentence>) {
    const favorites = this.getFavorites().map(f => f.id === id ? { ...f, ...updates } : f);
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  }

  getHistory(): HistoryItem[] {
    const saved = localStorage.getItem(HISTORY_KEY);
    if (!saved) return [];
    try {
      return JSON.parse(saved);
    } catch (e) {
      return [];
    }
  }

  addToHistory(text: string) {
    let history = this.getHistory();
    history.unshift({
      id: Math.random().toString(36).substr(2, 9),
      text,
      timestamp: Date.now()
    });
    
    // Keep last 50
    history = history.slice(0, 50);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  }

  exportFavorites(): string {
    const favorites = this.getFavorites();
    return JSON.stringify(favorites, null, 2);
  }

  importFavorites(json: string) {
    try {
      const imported = JSON.parse(json);
      if (Array.isArray(imported)) {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(imported));
        Logger.logInfo("SentenceService", "Favorites imported successfully");
      }
    } catch (e) {
      Logger.logError("SentenceService", "Failed to import favorites");
      throw e;
    }
  }
}

export const SentenceService = new SentenceServiceImpl();
