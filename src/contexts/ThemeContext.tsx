import React, { createContext, useContext, useState, ReactNode, useEffect } from "react";
import { SettingsService } from "../services/settingsService";

type Theme = "light" | "dark" | "high-contrast";

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => {
    const settings = SettingsService.getSettings();
    return settings.theme || "light";
  });

  useEffect(() => {
    // Listen for cross-tab or service-driven setting changes
    const syncTheme = () => {
      const settings = SettingsService.getSettings();
      if (settings.theme !== theme) {
        setTheme(settings.theme);
      }
    };
    const interval = setInterval(syncTheme, 1000);
    return () => clearInterval(interval);
  }, [theme]);

  const handleSetTheme = (newTheme: Theme) => {
    if (newTheme === theme) return;
    setTheme(newTheme);
    SettingsService.saveSettings({ theme: newTheme });
  };

  const value = React.useMemo(() => ({ theme, setTheme: handleSetTheme }), [theme]);

  return (
    <ThemeContext.Provider value={value}>
      <div className={`app-root ${theme} min-h-screen`}>
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within ThemeProvider");
  return context;
}
