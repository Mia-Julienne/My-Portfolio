"use client";

import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useSyncExternalStore,
} from "react";

export type Theme = "dark" | "light";

const STORAGE_KEY = "mia-theme";
const CHANGE_EVENT = "mia-theme-change";
const ThemeContext = createContext<{
  theme: Theme;
  toggleTheme: () => void;
}>({
  theme: "dark",
  toggleTheme: () => undefined,
});

function isTheme(value: string | null): value is Theme {
  return value === "dark" || value === "light";
}

function storedTheme(): Theme | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return isTheme(value) ? value : null;
  } catch {
    return null;
  }
}

function systemTheme(): Theme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function getThemeSnapshot(): Theme {
  const appliedTheme = document.documentElement.dataset.theme ?? null;
  return isTheme(appliedTheme) ? appliedTheme : systemTheme();
}

function getServerTheme(): Theme {
  return "dark";
}

function subscribeToTheme(onChange: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const handleSystemChange = () => {
    if (storedTheme()) return;
    document.documentElement.dataset.theme = systemTheme();
    window.dispatchEvent(new Event(CHANGE_EVENT));
  };
  const handleThemeChange = () => onChange();

  window.addEventListener(CHANGE_EVENT, handleThemeChange);
  window.addEventListener("storage", handleSystemChange);
  media.addEventListener("change", handleSystemChange);

  return () => {
    window.removeEventListener(CHANGE_EVENT, handleThemeChange);
    window.removeEventListener("storage", handleSystemChange);
    media.removeEventListener("change", handleSystemChange);
  };
}

export function ThemeProvider({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const theme = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerTheme,
  );

  useLayoutEffect(() => {
    const savedTheme = storedTheme();
    document.documentElement.dataset.theme = savedTheme ?? systemTheme();
  }, []);

  const toggleTheme = useCallback(() => {
    const nextTheme = getThemeSnapshot() === "dark" ? "light" : "dark";
    try {
      window.localStorage.setItem(STORAGE_KEY, nextTheme);
    } catch {
      document.documentElement.dataset.theme = nextTheme;
      window.dispatchEvent(new Event(CHANGE_EVENT));
      return;
    }
    document.documentElement.dataset.theme = nextTheme;
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, []);

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
