import { createContext, useContext, useEffect, useMemo, useState } from "react";

// Keep in sync with the inline script in index.html, which applies the theme before first paint.
const STORAGE_KEY = "ceivoice:theme";
const THEMES = ["light", "dark", "system"];
const META_COLOR = { light: "#f3f4f6", dark: "#0e1014" };

const ThemeContext = createContext(null);

const readPreference = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return THEMES.includes(saved) ? saved : "system";
  } catch {
    return "system";
  }
};

const systemPrefersDark = () => window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;

/** Provides the theme preference (light, dark or system) and the theme actually shown. */
export function ThemeProvider({ children }) {
  const [preference, setPreference] = useState(readPreference);
  const [systemDark, setSystemDark] = useState(systemPrefersDark);

  // Follow the operating system while the preference is "system".
  useEffect(() => {
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!media) return undefined;
    const onChange = (e) => setSystemDark(e.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const resolved = preference === "system" ? (systemDark ? "dark" : "light") : preference;

  useEffect(() => {
    document.documentElement.classList.toggle("dark", resolved === "dark");
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", META_COLOR[resolved]);
  }, [resolved]);

  const value = useMemo(
    () => ({
      preference,
      resolved,
      setPreference: (next) => {
        if (!THEMES.includes(next)) return;
        try {
          localStorage.setItem(STORAGE_KEY, next);
        } catch {
          // Storage can be blocked (private mode); the choice still applies for this visit.
        }
        setPreference(next);
      },
    }),
    [preference, resolved]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
