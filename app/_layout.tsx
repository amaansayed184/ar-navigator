import '@/utils/polyfills'; // must stay first — see file
import {
  DarkTheme,
  DefaultTheme,
  type Theme as NavigationTheme,
  ThemeProvider as NavThemeProvider,
} from '@react-navigation/native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { vars } from 'nativewind';
import { useEffect } from 'react';
import { Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import 'react-native-reanimated';
import '../global.css';

import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Colors, type ColorScheme } from '@/constants/colors';
import { ThemeProvider, useAppTheme } from '@/context/ThemeContext';
import { useLocationStore } from '@/store/locationStore';
import { useNavStore } from '@/store/navStore';
import { installWebFonts } from '@/utils/webFonts';

SplashScreen.preventAutoHideAsync();
installWebFonts();

// Dev-only (web): expose stores so the flow can be scripted from the browser console / tests.
if (__DEV__ && Platform.OS === 'web') {
  (globalThis as unknown as { __arnav: unknown }).__arnav = {
    nav: useNavStore,
    location: useLocationStore,
  };
}

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 5 * 60 * 1000 } },
});

// Same CSS-variable bridge as mobile-app/app/_layout.tsx, so NativeWind tokens resolve identically.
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

  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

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
      <View className={`flex-1 ${isDark ? 'dark' : ''}`} style={themeVars[colorScheme]}>
        <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }} />
        <StatusBar style={isDark ? 'light' : 'dark'} translucent />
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
