import { createContext, useContext, useEffect, useMemo, useState } from "react";

// Keep in sync with the inline script in index.html, which applies the theme before first paint.
const STORAGE_KEY = "ceivoice:theme";
const THEMES = ["light", "dark"];
const META_COLOR = { light: "#f3f4f6", dark: "#0e1014" };

const ThemeContext = createContext(null);

// Until someone picks a theme, start with the one their device uses.
const readTheme = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (THEMES.includes(saved)) return saved;
  } catch {
    // Storage can be blocked (private mode); fall through to the device setting.
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

/** Provides the current theme ("light" or "dark") and a setter that remembers the choice. */
export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(readTheme);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", META_COLOR[theme]);
  }, [theme]);

  const value = useMemo(
    () => ({
      theme,
      setTheme: (next) => {
        if (!THEMES.includes(next)) return;
        try {
          localStorage.setItem(STORAGE_KEY, next);
        } catch {
          // The choice still applies for this visit.
        }
        setThemeState(next);
      },
    }),
    [theme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
