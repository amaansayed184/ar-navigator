import React from 'react';
import { View, type ViewStyle } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors } from '@/constants/colors';
import { Theme } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';

export interface AppScreenProps {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  safeArea?: boolean | 'top' | 'bottom';
  keyboardAware?: boolean;
  style?: ViewStyle;
}

export function AppScreen({
  children,
  scroll = false,
  padded = true,
  safeArea = true,
  keyboardAware = false,
  style,
}: AppScreenProps) {
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];
  const insets = useSafeAreaInsets();

  const paddingTop = safeArea === true || safeArea === 'top' ? insets.top : 0;
  const paddingBottom = safeArea === true || safeArea === 'bottom' ? insets.bottom : 0;

  if (scroll) {
    if (keyboardAware) {
      return (
        <KeyboardAwareScrollView
          style={{ flex: 1, backgroundColor: palette.background }}
          contentContainerStyle={[
            { paddingTop, paddingBottom: paddingBottom + Theme.spacing['4xl'] * 2 },
            padded && { paddingHorizontal: Theme.spacing.lg },
            style,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          enableOnAndroid={true}
          extraHeight={140}
          extraScrollHeight={140}
        >
          {children}
        </KeyboardAwareScrollView>
      );
    }

    return (
      <View style={{ flex: 1, backgroundColor: palette.background }}>
        <KeyboardAwareScrollView // We can use it just as a scroll view anyway for consistency, or keep it simple. Actually, we'll just use it if scroll is true to avoid duplicate imports, or we can just import ScrollView. We'll use KeyboardAwareScrollView for all scrolls since it falls back to ScrollView.
          style={{ flex: 1 }}
          contentContainerStyle={[
            { paddingTop, paddingBottom: paddingBottom + Theme.spacing['4xl'] * 2 },
            padded && { paddingHorizontal: Theme.spacing.lg },
            style,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          enableOnAndroid={false}
        >
          {children}
        </KeyboardAwareScrollView>
      </View>
    );
  }

  return (
    <View
      style={[
        { flex: 1, backgroundColor: palette.background, paddingTop, paddingBottom },
        padded && { paddingHorizontal: Theme.spacing.lg },
        style,
      ]}
    >
      {children}
    </View>
  );
}
