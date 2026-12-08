import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  type Theme as NavigationTheme,
  ThemeProvider as NavThemeProvider,
  useRouter,
  useSegments,
} from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { vars } from 'nativewind';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';
import '../global.css';

import { Colors, type ColorScheme } from '@/constants/colors';
import { ThemeProvider, useAppTheme } from '@/context/ThemeContext';
import { useAuthStore } from '@/store/authStore';
import { AuthService } from '@/services/auth';
import { usePreferences } from '@/hooks/useUser';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { shouldRetryQuery } from '@/utils/queryPolicy';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: shouldRetryQuery,
      gcTime: 30 * 60 * 1000,
      staleTime: 5 * 60 * 1000,
    },
  },
});

function buildVars(scheme: ColorScheme) {
  const palette = Colors[scheme];
  const entries = (Object.entries(palette) as [string, string][]).map(([key, value]) => {
    const varName = `--${key.replace(/([A-Z])/g, '-$1').toLowerCase()}` as `--${string}`;
    return [varName, value] as const;
  });
  return vars(Object.fromEntries(entries) as Record<`--${string}`, string>);
}

const themeVars: Record<ColorScheme, ReturnType<typeof vars>> = {
  dark: buildVars('dark'),
  light: buildVars('light'),
};

function RootLayoutInner() {
  const { colorScheme } = useAppTheme();
  const isDark = colorScheme === 'dark';
  const palette = Colors[colorScheme];

  const isHydrated = useAuthStore((s) => s.isHydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const segments = useSegments();
  const router = useRouter();

  // Only fetched once authenticated (see `enabled` below) — drives the
  // first-time-onboarding redirect. Server-side (user_preferences.onboarded_at)
  // rather than a client AsyncStorage flag, so it survives reinstall/relogin
  // elsewhere.
  const { data: prefsRes, isSuccess: prefsLoaded } = usePreferences({ enabled: isAuthenticated });

  // Initialize Auth
  useEffect(() => {
    const sub = AuthService.initializeAuthListener();
    return () => sub?.unsubscribe();
  }, []);

  // Auth Guard Routing
  useEffect(() => {
    if (!isHydrated) return;

    const inAuthGroup = segments[0] === '(auth)';
    // register.tsx sends new signups straight here; also where a returning
    // user who never finished onboarding gets redirected below — either way,
    // it's the one (auth) screen an authenticated user is allowed to be on.
    const onOnboarding = inAuthGroup && (segments as string[])[1] === 'onboarding';

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup && !onOnboarding) {
      router.replace('/(tabs)');
    } else if (isAuthenticated && !segments[0]) {
      // Handles the index route when authenticated
      router.replace('/(tabs)');
    } else if (isAuthenticated && !inAuthGroup && prefsLoaded && !prefsRes?.data?.onboarded_at) {
      router.replace('/(auth)/onboarding');
    }
  }, [isHydrated, isAuthenticated, segments, router, prefsLoaded, prefsRes]);

  // Hide splash when hydrated
  useEffect(() => {
    if (isHydrated) {
      SplashScreen.hideAsync();
    }
  }, [isHydrated]);

  const navigationTheme: NavigationTheme = {
    ...(isDark ? DarkTheme : DefaultTheme),
    colors: {
      ...(isDark ? DarkTheme.colors : DefaultTheme.colors),
      primary: palette.primary,
      background: palette.background,
      card: palette.surface,
      text: palette.onSurface,
      border: palette.outline,
      notification: palette.error,
    },
  };

  return (
    <NavThemeProvider value={navigationTheme}>
      {/* This View's className controls NativeWind dark-mode for the whole tree */}
      <View className={`flex-1 ${isDark ? 'dark' : ''}`} style={themeVars[colorScheme]}>
        {/* BottomSheetModalProvider must live INSIDE the vars View so portals inherit CSS vars */}
        <BottomSheetModalProvider>
          <Stack
            screenOptions={{
              headerShown: false,
              animation: 'slide_from_right',
              gestureEnabled: true,
              fullScreenGestureEnabled: true,
            }}
          />
          <StatusBar style={isDark ? 'light' : 'dark'} />
        </BottomSheetModalProvider>
      </View>
    </NavThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <RootLayoutInner />
          </ThemeProvider>
        </QueryClientProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}
