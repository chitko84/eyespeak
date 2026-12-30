import { Logger } from "@/utils/logger";

export interface GridZone {
  id: string;
  label: string;
  phrase: string;
  icon: string;
  color: string;
}

export interface GridLayout {
  id: string;
  name: string;
  zones: GridZone[];
  isDefault?: boolean;
}

const STORAGE_KEY = "eye_speak_layouts";
const ACTIVE_LAYOUT_KEY = "eye_speak_active_layout_id";

export const DEFAULT_ZONES: GridZone[] = [
  { id: "1", label: "I need", phrase: "I need something", icon: "Plus", color: "bg-blue-500" },
  { id: "2", label: "Help", phrase: "Please help me", icon: "PhoneCall", color: "bg-red-500" },
  { id: "3", label: "Yes", phrase: "Yes", icon: "User", color: "bg-emerald-500" },
  { id: "4", label: "No", phrase: "No", icon: "User", color: "bg-slate-500" },
  { id: "5", label: "Hungry", phrase: "I am hungry", icon: "Heart", color: "bg-orange-500" },
  { id: "6", label: "Thirsty", phrase: "I am thirsty", icon: "Coffee", color: "bg-cyan-500" },
  { id: "7", label: "Pain", phrase: "I am in pain", icon: "Heart", color: "bg-rose-500" },
  { id: "8", label: "Tired", phrase: "I am tired", icon: "Moon", color: "bg-indigo-500" },
  { id: "9", label: "Happy", phrase: "I feel happy", icon: "Heart", color: "bg-pink-500" },
  { id: "10", label: "Sad", phrase: "I feel sad", icon: "Heart", color: "bg-slate-400" },
  { id: "11", label: "Cold", phrase: "I am cold", icon: "Moon", color: "bg-blue-300" },
  { id: "12", label: "Hot", phrase: "I am hot", icon: "Coffee", color: "bg-orange-300" },
];

export const DEFAULT_LAYOUT: GridLayout = {
  id: "default",
  name: "Daily Essentials",
  zones: DEFAULT_ZONES,
  isDefault: true
};

class GridServiceImpl {
  getLayouts(): GridLayout[] {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [DEFAULT_LAYOUT];
    try {
      return JSON.parse(saved);
    } catch (e) {
      Logger.logError("GridService", e);
      return [DEFAULT_LAYOUT];
    }
  }

  saveLayouts(layouts: GridLayout[]) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(layouts));
  }

  getActiveLayout(): GridLayout {
    const activeId = localStorage.getItem(ACTIVE_LAYOUT_KEY);
    const layouts = this.getLayouts();
    return layouts.find(l => l.id === activeId) || layouts[0];
  }

  setActiveLayout(id: string) {
    localStorage.setItem(ACTIVE_LAYOUT_KEY, id);
  }

  addLayout(name: string): GridLayout {
    const layouts = this.getLayouts();
    const newLayout: GridLayout = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      zones: [...DEFAULT_ZONES]
    };
    this.saveLayouts([...layouts, newLayout]);
    return newLayout;
  }

  updateLayout(layout: GridLayout) {
    const layouts = this.getLayouts();
    const index = layouts.findIndex(l => l.id === layout.id);
    if (index !== -1) {
      layouts[index] = layout;
      this.saveLayouts(layouts);
    }
  }

  deleteLayout(id: string) {
    if (id === "default") return;
    const layouts = this.getLayouts().filter(l => l.id !== id);
    this.saveLayouts(layouts);
    if (localStorage.getItem(ACTIVE_LAYOUT_KEY) === id) {
      localStorage.setItem(ACTIVE_LAYOUT_KEY, "default");
    }
  }

  resetToDefaults() {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.setItem(ACTIVE_LAYOUT_KEY, "default");
  }
}

export const GridService = new GridServiceImpl();
