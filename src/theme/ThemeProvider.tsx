import { createContext, useContext, useMemo, type PropsWithChildren } from 'react';
import { useColorScheme } from 'react-native';

import { darkTokens, lightTokens, setCompatibilityTheme, type AppTokens, type ResolvedTheme, type ThemeMode } from '@/theme';
import { usePreferencesStore } from '@/store/preferences-store';

type ThemeContextValue = {
  mode: ThemeMode;
  resolvedMode: ResolvedTheme;
  tokens: AppTokens;
  setMode: (mode: ThemeMode) => Promise<void>;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function AppThemeProvider({ children }: PropsWithChildren) {
  const systemMode = useColorScheme();
  const preference = usePreferencesStore((state) => state.themeMode);
  const setThemePreference = usePreferencesStore((state) => state.setThemeMode);
  const isHydrated = usePreferencesStore((state) => state.isHydrated);

  const resolvedMode: ResolvedTheme =
    preference === 'system' ? (systemMode === 'dark' ? 'dark' : 'light') : preference;
  const tokens = resolvedMode === 'dark' ? darkTokens : lightTokens;
  setCompatibilityTheme(tokens);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode: preference,
      resolvedMode,
      tokens,
      setMode: setThemePreference,
    }),
    [preference, resolvedMode, setThemePreference, tokens],
  );

  return (
    <ThemeContext.Provider value={value}>
      {isHydrated ? children : null}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within AppThemeProvider.');
  return context;
}
