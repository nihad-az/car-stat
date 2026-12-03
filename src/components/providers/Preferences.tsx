"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { UnitSystem } from "@/lib/units";

export type Theme = "light" | "dark";

type Preferences = {
  theme: Theme;
  toggleTheme: () => void;
  units: UnitSystem;
  setUnits: (units: UnitSystem) => void;
};

const PreferencesContext = createContext<Preferences | null>(null);

const THEME_KEY = "theme";
const UNITS_KEY = "units";

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private mode or storage disabled: preference just won't persist */
  }
};

/**
 * Runs before React hydrates (see layout.tsx) so the page never flashes the
 * wrong theme. Falls back to the OS setting when the user hasn't chosen.
 */
export const themeScript = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");var d=t==="dark"||(t!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);document.documentElement.style.colorScheme=d?"dark":"light"}catch(e){}})()`;

const applyTheme = (theme: Theme) => {
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.style.colorScheme = theme;
};

export function PreferencesProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");
  const [units, setUnitsState] = useState<UnitSystem>("metric");

  useEffect(() => {
    setTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");
    if (read(UNITS_KEY) === "imperial") setUnitsState("imperial");

    // Follow the OS until the user picks a theme explicitly.
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e: MediaQueryListEvent) => {
      if (read(THEME_KEY)) return;
      const next: Theme = e.matches ? "dark" : "light";
      applyTheme(next);
      setTheme(next);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next: Theme = current === "dark" ? "light" : "dark";
      applyTheme(next);
      write(THEME_KEY, next);
      return next;
    });
  }, []);

  const setUnits = useCallback((next: UnitSystem) => {
    setUnitsState(next);
    write(UNITS_KEY, next);
  }, []);

  const value = useMemo(
    () => ({ theme, toggleTheme, units, setUnits }),
    [theme, toggleTheme, units, setUnits]
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): Preferences {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences must be used inside <PreferencesProvider>");
  return ctx;
}

/** Shorthand for components that only format numbers. */
export const useUnits = () => usePreferences().units;
