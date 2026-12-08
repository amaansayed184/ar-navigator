import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { AppText } from '@/components/primitives/AppText';
import { Colors } from '@/constants/colors';
import { useAppTheme } from '@/context/ThemeContext';
import type { TextColor } from '@/components/primitives/AppText';

interface ScoreBarProps {
  value: number; // 0 to 1
  label: string;
  color?: TextColor;
}

export function ScoreBar({ value, label, color = 'accent' }: ScoreBarProps) {
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(Math.max(0, Math.min(1, value)), { duration: 600 });
  }, [value, progress]);

  const barStyle = useAnimatedStyle(() => {
    return {
      width: `${progress.value * 100}%`,
    };
  });

  const getBackgroundColor = () => {
    switch (color) {
      case 'accent':
        return palette.primary;
      case 'error':
        return palette.error;
      case 'success':
        return palette.success; // actually success is emerald which maps to secondary
      case 'default':
        return palette.onSurface;
      case 'muted':
        return palette.onSurfaceMuted;
      default:
        return palette.primary;
    }
  };

  return (
    <View className="w-full">
      <View className="mb-1 flex-row justify-between">
        <AppText variant="label-md" color="default">
          {label}
        </AppText>
        <AppText variant="label-sm" color={color}>
          {Math.round(value * 100)}%
        </AppText>
      </View>
      <View className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
        <Animated.View
          className="h-full rounded-full"
          style={[barStyle, { backgroundColor: getBackgroundColor() }]}
        />
      </View>
    </View>
  );
}
