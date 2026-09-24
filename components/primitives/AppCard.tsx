import React, { useMemo } from 'react';
import { Pressable, View, type ViewProps, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Colors } from '@/constants/colors';
import { Theme } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type AppCardVariant = 'default' | 'flat' | 'outlined' | 'hero';

export interface AppCardProps extends ViewProps {
  variant?: AppCardVariant;
  onPress?: () => void;
}

export function AppCard({ variant = 'default', onPress, style, children, ...props }: AppCardProps) {
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];

  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
    };
  });

  const handlePressIn = () => {
    if (onPress) {
      scale.value = withTiming(0.97, { duration: Theme.animation.duration.fast });
      // Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handlePressOut = () => {
    if (onPress) {
      scale.value = withTiming(1, { duration: Theme.animation.duration.fast });
    }
  };

  const cardStyle = useMemo(() => {
    const baseStyle: ViewStyle = {
      borderRadius: Theme.radius.xl,
      overflow: 'hidden',
    };

    switch (variant) {
      case 'default':
        return {
          ...baseStyle,
          backgroundColor: palette.surfaceRaised,
          ...(colorScheme === 'light' ? Theme.shadows.light.md : {}),
        };
      case 'flat':
        return {
          ...baseStyle,
          backgroundColor: palette.surfaceSubtle,
        };
      case 'outlined':
        return {
          ...baseStyle,
          backgroundColor: palette.surface,
          borderWidth: 1,
          borderColor: palette.outline,
        };
      case 'hero':
        return {
          ...baseStyle,
          borderRadius: 0,
          backgroundColor: palette.surface,
        };
    }
  }, [variant, palette, colorScheme]);

  if (onPress) {
    return (
      <AnimatedPressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[cardStyle, animatedStyle, style]}
        {...(props as any)}
      >
        {children}
      </AnimatedPressable>
    );
  }

  return (
    <View style={[cardStyle, style]} {...props}>
      {children}
    </View>
  );
}
