import * as SecureStore from 'expo-secure-store';
import * as Localization from 'expo-localization';
import { Platform } from 'react-native';
import { create } from 'zustand';
import i18n from '@/i18n';

import type { ThemeMode } from '@/theme';

export type AppLanguage = 'en' | 'hi' | 'mr';

const themeKey = 'jbsolar_pref_theme';
const languageKey = 'jbsolar_pref_language';

type PreferencesState = {
  themeMode: ThemeMode;
  language: AppLanguage;
  isHydrated: boolean;
  hydrate: () => Promise<void>;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  setLanguage: (language: AppLanguage) => Promise<void>;
};

function readWebPreference(key: string): string | null {
  if (Platform.OS !== 'web') return null;
  return globalThis.localStorage?.getItem(key) ?? null;
}

async function readPreference(key: string): Promise<string | null> {
  if (Platform.OS === 'web') return readWebPreference(key);
  return SecureStore.getItemAsync(key);
}

async function writePreference(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    globalThis.localStorage?.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

export function supportedDeviceLanguage(locales: readonly string[]): AppLanguage {
  const locale = locales[0]?.toLowerCase() ?? '';
  if (locale.startsWith('hi')) return 'hi';
  if (locale.startsWith('mr')) return 'mr';
  return 'en';
}

export const usePreferencesStore = create<PreferencesState>((set, get) => ({
  themeMode: 'system',
  language: 'en',
  isHydrated: false,
  hydrate: async () => {
    if (get().isHydrated) return;
    const [storedTheme, storedLanguage] = await Promise.all([
      readPreference(themeKey),
      readPreference(languageKey),
    ]);
    set({
      themeMode:
        storedTheme === 'light' || storedTheme === 'dark' || storedTheme === 'system'
          ? storedTheme
          : 'system',
      language:
        storedLanguage === 'en' || storedLanguage === 'hi' || storedLanguage === 'mr'
          ? storedLanguage
          : supportedDeviceLanguage(Localization.getLocales().map((locale) => locale.languageCode ?? '')),
      isHydrated: true,
    });
  },
  setThemeMode: async (mode) => {
    const previousMode = get().themeMode;
    set({ themeMode: mode });
    try {
      await writePreference(themeKey, mode);
    } catch (error) {
      if (get().themeMode === mode) set({ themeMode: previousMode });
      throw error;
    }
  },
  setLanguage: async (language) => {
    await writePreference(languageKey, language);
    await i18n.changeLanguage(language);
    set({ language });
  },
}));
