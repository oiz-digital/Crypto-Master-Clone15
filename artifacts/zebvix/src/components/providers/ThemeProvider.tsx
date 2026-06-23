import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from "react";
import {
  ZebvixThemeConfig, DEFAULT_THEME, THEME_STORAGE_KEY,
  applyThemeToDOM, loadThemeFromStorage, saveThemeToStorage,
} from "@/lib/theme";

interface ThemeContextValue {
  theme: ZebvixThemeConfig;
  setTheme: (config: ZebvixThemeConfig) => void;
  updateToken: (key: keyof ZebvixThemeConfig, value: any) => void;
  resetToDefault: () => void;
  isLoading: boolean;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: DEFAULT_THEME,
  setTheme: () => {},
  updateToken: () => {},
  resetToDefault: () => {},
  isLoading: true,
});

export function ZebvixThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ZebvixThemeConfig>(DEFAULT_THEME);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const local = loadThemeFromStorage();
    applyThemeToDOM(local);
    setThemeState(local);

    // Try to fetch from server (non-blocking)
    const token = localStorage.getItem("accessToken");
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    fetch("/api/v1/theme", { headers })
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data?.themeConfig) {
          const merged = { ...DEFAULT_THEME, ...data.themeConfig };
          applyThemeToDOM(merged);
          setThemeState(merged);
          saveThemeToStorage(merged);
        }
      })
      .catch(() => { /* server theme is optional */ })
      .finally(() => setIsLoading(false));
  }, []);

  const setTheme = useCallback((config: ZebvixThemeConfig) => {
    applyThemeToDOM(config);
    setThemeState(config);
    saveThemeToStorage(config);
  }, []);

  const updateToken = useCallback((key: keyof ZebvixThemeConfig, value: any) => {
    setThemeState(prev => {
      const next = { ...prev, [key]: value };
      applyThemeToDOM(next);
      saveThemeToStorage(next);
      return next;
    });
  }, []);

  const resetToDefault = useCallback(() => {
    applyThemeToDOM(DEFAULT_THEME);
    setThemeState(DEFAULT_THEME);
    saveThemeToStorage(DEFAULT_THEME);
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, updateToken, resetToDefault, isLoading }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useZebvixTheme() {
  return useContext(ThemeContext);
}
