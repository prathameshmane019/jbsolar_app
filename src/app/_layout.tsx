import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { config } from '@gluestack-ui/config';
import { GluestackUIProvider } from '@gluestack-ui/themed';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationThemeProvider, usePathname, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import { FeedbackProvider } from '@/components/feedback-provider';
import { useAuthStore } from '@/store/auth-store';
import { usePreferencesStore } from '@/store/preferences-store';
import { AppThemeProvider, useTheme } from '@/theme/ThemeProvider';
import i18n from '@/i18n';

SplashScreen.preventAutoHideAsync().catch((error: unknown) => {
  console.error('Could not keep the splash screen visible.', error);
});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 2 * 60_000,
      gcTime: 30 * 60_000,
      refetchOnReconnect: true,
      refetchOnWindowFocus: true,
    },
  },
});

export default function RootLayout() {
  const hydrate = useAuthStore((state) => state.hydrate);
  const hydratePreferences = usePreferencesStore((state) => state.hydrate);

  useEffect(() => {
    Promise.all([hydratePreferences(), hydrate()])
      .catch((error: unknown) => {
        console.error('Could not restore saved app preferences or agent session.', error);
      })
      .finally(() => {
        SplashScreen.hideAsync().catch((error: unknown) => {
          console.error('Could not hide the splash screen.', error);
        });
      });
  }, [hydrate, hydratePreferences]);

  useEffect(() => {
    if (Platform.OS === 'web') return;

    const subscription = AppState.addEventListener('change', (state) => {
      focusManager.setFocused(state === 'active');
    });
    return () => subscription.remove();
  }, []);

  return (
    <AppThemeProvider>
      <GluestackUIProvider config={config}>
        <FeedbackProvider>
          <QueryClientProvider client={queryClient}>
            <AppRoot />
          </QueryClientProvider>
        </FeedbackProvider>
      </GluestackUIProvider>
    </AppThemeProvider>
  );
}

function AppRoot() {
  const language = usePreferencesStore((state) => state.language);

  useEffect(() => {
    void i18n.changeLanguage(language);
  }, [language]);

  return <AppNavigator />;
}

function AppNavigator() {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedMode, tokens } = useTheme();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isHydrated = useAuthStore((state) => state.isHydrated);

  useEffect(() => {
    if (!isHydrated) return;
    if (!isAuthenticated && pathname !== '/' && pathname !== '/login') {
      router.replace('/login');
    } else if (isAuthenticated && pathname === '/login') {
      router.replace('/dashboard');
    }
  }, [isAuthenticated, isHydrated, pathname, router]);

  useEffect(() => {
    if (Platform.OS === 'android') {
      void SystemUI.setBackgroundColorAsync(tokens.colors.background);
    }
  }, [tokens.colors.background]);

  const navigationTheme = resolvedMode === 'dark'
    ? {
        ...DarkTheme,
        colors: {
          ...DarkTheme.colors,
          background: tokens.colors.background,
          card: tokens.colors.surface,
          border: tokens.colors.border,
          text: tokens.colors.textPrimary,
          primary: tokens.colors.primary,
        },
      }
    : {
        ...DefaultTheme,
        colors: {
          ...DefaultTheme.colors,
          background: tokens.colors.background,
          card: tokens.colors.surface,
          border: tokens.colors.border,
          text: tokens.colors.textPrimary,
          primary: tokens.colors.primary,
        },
      };

  return (
    <NavigationThemeProvider value={navigationTheme}>
      <StatusBar style={resolvedMode === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: tokens.colors.background },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="farmers/[id]" />
        <Stack.Screen name="policy/[id]" />
        <Stack.Screen name="workflow" />
      </Stack>
    </NavigationThemeProvider>
  );
}
