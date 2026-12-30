
import { CalibrationPoint } from "@/types";
import { Logger } from "@/utils/logger";

export interface UserProfile {
  id: string;
  name: string;
  isGuest: boolean;
  calibrationData: CalibrationPoint[] | null;
  calibrationMap: { minX: number; maxX: number; minY: number; maxY: number } | null;
  lastUsed: number;
}

const STORAGE_KEY = "eye_speak_users";
const CURRENT_USER_ID_KEY = "eye_speak_current_user_id";

export class UserProfileService {
  /**
   * Gets all stored user profiles
   */
  static getUsers(): UserProfile[] {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    try {
      return JSON.parse(saved);
    } catch (e) {
      Logger.logError("UserProfileService", "Failed to parse users from localStorage");
      return [];
    }
  }

  /**
   * Gets the currently active user profile
   */
  static getCurrentUser(): UserProfile | null {
    const userId = localStorage.getItem(CURRENT_USER_ID_KEY);
    if (!userId) return null;
    
    const users = this.getUsers();
    return users.find(u => u.id === userId) || null;
  }

  /**
   * Sets a user as active
   */
  static setCurrentUser(userId: string) {
    localStorage.setItem(CURRENT_USER_ID_KEY, userId);
    
    // Update last used timestamp
    const users = this.getUsers();
    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex !== -1) {
      users[userIndex].lastUsed = Date.now();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    }
  }

  /**
   * Creates or updates a user profile
   */
  static saveUser(user: UserProfile) {
    const users = this.getUsers();
    const index = users.findIndex(u => u.id === user.id);
    
    if (index !== -1) {
      users[index] = user;
    } else {
      users.push(user);
    }
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    Logger.logInfo("UserProfileService", `Saved user: ${user.name}`);
  }

  /**
   * Updates calibration for current user
   */
  static updateCalibration(
    userId: string, 
    data: CalibrationPoint[], 
    map: { minX: number; maxX: number; minY: number; maxY: number }
  ) {
    const users = this.getUsers();
    const index = users.findIndex(u => u.id === userId);
    
    if (index !== -1) {
      users[index].calibrationData = data;
      users[index].calibrationMap = map;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
      Logger.logInfo("UserProfileService", `Updated calibration for user: ${users[index].name}`);
    }
  }

  /**
   * Deletes a user profile
   */
  static deleteUser(userId: string) {
    const users = this.getUsers().filter(u => u.id !== userId);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
    
    if (localStorage.getItem(CURRENT_USER_ID_KEY) === userId) {
      localStorage.removeItem(CURRENT_USER_ID_KEY);
    }
  }
}
