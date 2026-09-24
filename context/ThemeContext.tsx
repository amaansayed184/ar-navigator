import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useColorScheme as useSystemColorScheme } from 'react-native';

import type { ColorScheme } from '@/constants/colors';

const STORAGE_KEY = '@theme';

// ─── Context ────────────────────────────────────────────────────────────────

// The user's stored preference — 'system' means "follow the OS setting",
// distinct from `colorScheme` below, which is always the concrete resolved
// value actually applied to the UI.
export type ThemeMode = 'light' | 'dark' | 'system';

type ThemeContextValue = {
  colorScheme: ColorScheme;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  // Convenience for the light/dark quick-toggle button — always sets an
  // explicit mode (never 'system'), flipping off of the currently resolved scheme.
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue>({
  colorScheme: 'dark',
  themeMode: 'system',
  setThemeMode: () => {},
  toggleTheme: () => {},
});

// ─── Provider ────────────────────────────────────────────────────────────────

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useSystemColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>('system');
  const [isReady, setIsReady] = useState(false);

  // Hydrate from AsyncStorage on mount
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (stored === 'light' || stored === 'dark' || stored === 'system') {
          setThemeModeState(stored);
        }
      })
      .finally(() => setIsReady(true));
  }, []);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
    AsyncStorage.setItem(STORAGE_KEY, mode);
  }, []);

  const colorScheme: ColorScheme =
    themeMode === 'system' ? (systemScheme === 'light' ? 'light' : 'dark') : themeMode;

  const toggleTheme = useCallback(() => {
    setThemeMode(colorScheme === 'dark' ? 'light' : 'dark');
  }, [colorScheme, setThemeMode]);

  // Don't render children until we've read the stored preference
  if (!isReady) return null;

  return (
    <ThemeContext.Provider value={{ colorScheme, themeMode, setThemeMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useAppTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
