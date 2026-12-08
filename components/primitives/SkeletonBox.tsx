import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import { View, StyleSheet, type DimensionValue } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  interpolate,
} from 'react-native-reanimated';

import { Colors } from '@/constants/colors';
import { Theme } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';

export interface SkeletonBoxProps {
  width?: DimensionValue;
  height?: DimensionValue;
  radius?: keyof typeof Theme.radius;
  flex?: number;
  children?: React.ReactNode;
}

export function SkeletonBox({ width, height, radius = 'md', flex, children }: SkeletonBoxProps) {
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];
  const layoutWidth = useSharedValue(300);

  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, {
        duration: 1200,
        easing: Easing.linear,
      }),
      -1,
      false,
    );
  }, [progress]);

  const animatedStyle = useAnimatedStyle(() => {
    const translateX = interpolate(progress.value, [0, 1], [-layoutWidth.value, layoutWidth.value]);
    return {
      transform: [{ translateX }],
    };
  });

  // Calculate the shimmer colors based on the theme
  // We want a subtle shimmer, so we mix the surface color with a slightly lighter/darker tone
  const shimmerColor = colorScheme === 'dark' ? '#2A2E3B' : '#F1F5F9';

  return (
    <View
      onLayout={(e) => {
        layoutWidth.value = e.nativeEvent.layout.width;
      }}
      style={{
        width,
        height,
        flex,
        borderRadius: Theme.radius[radius],
        backgroundColor: palette.surface,
        overflow: 'hidden',
      }}
    >
      {children}
      <Animated.View style={[StyleSheet.absoluteFill, animatedStyle]}>
        <LinearGradient
          colors={['transparent', shimmerColor, 'transparent']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}
