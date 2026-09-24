import React, { useMemo } from 'react';
import { Pressable, Text, View, type PressableProps } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Colors } from '@/constants/colors';
import { Theme } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type AppChipVariant = 'filter' | 'tag' | 'score';

export interface AppChipProps extends Omit<PressableProps, 'style' | 'className'> {
  label: string;
  variant?: AppChipVariant;
  active?: boolean;
  value?: number | string; // Used for 'score' variant
  leftIcon?: React.ReactNode;
  onPress?: () => void;
}

export function AppChip({
  label,
  variant = 'tag',
  active = false,
  value,
  leftIcon,
  onPress,
  disabled,
  ...props
}: AppChipProps) {
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];
  const scale = useSharedValue(1);

  const isInert = disabled || !onPress;

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
    };
  });

  const handlePressIn = (e: any) => {
    if (!isInert) {
      scale.value = withTiming(0.96, { duration: Theme.animation.duration.fast });
    }
    if (props.onPressIn) props.onPressIn(e);
  };

  const handlePressOut = (e: any) => {
    if (!isInert) {
      scale.value = withTiming(1, { duration: Theme.animation.duration.fast });
    }
    if (props.onPressOut) props.onPressOut(e);
  };

  const { containerStyle, textStyle, valueStyle } = useMemo(() => {
    let bg: string = palette.surfaceSubtle;
    let border: string = 'transparent';
    let textCol: string = palette.onSurfaceMuted;

    if (variant === 'filter') {
      if (active) {
        bg = palette.primary;
        textCol = palette.onPrimary;
      } else {
        bg = palette.surface;
        border = palette.outline;
        textCol = palette.onSurface;
      }
    } else if (variant === 'score') {
      bg = palette.surfaceRaised;
      border = palette.outline;
      textCol = palette.onSurface;
    }

    return {
      containerStyle: {
        backgroundColor: bg,
        borderColor: border,
        borderWidth: border !== 'transparent' ? 1 : 0,
        paddingHorizontal: Theme.spacing.md,
        paddingVertical: Theme.spacing.sm,
        borderRadius: Theme.radius.full,
        flexDirection: 'row' as const,
        alignItems: 'center' as const,
        alignSelf: 'flex-start' as const,
        flexShrink: 0,
        gap: Theme.spacing.xs,
        opacity: disabled ? 0.5 : 1,
      },
      textStyle: {
        color: textCol,
        fontSize: 14,
        fontWeight: '500' as const,
        fontFamily: 'Inter',
      },
      valueStyle: {
        color: textCol,
        fontSize: 14,
        fontWeight: '700' as const,
        fontFamily: 'Inter',
      },
    };
  }, [variant, active, palette, disabled]);

  const formattedLabel = label.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  const Inner = (
    <>
      {leftIcon && <View>{leftIcon}</View>}
      <Text style={textStyle} numberOfLines={1}>
        {formattedLabel}
      </Text>
      {variant === 'score' && value !== undefined && (
        <Text style={valueStyle} numberOfLines={1}>
          {value}
        </Text>
      )}
    </>
  );

  if (isInert) {
    return <View style={containerStyle}>{Inner}</View>;
  }

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      style={[containerStyle, animatedStyle]}
      {...props}
    >
      {Inner}
    </AnimatedPressable>
  );
}
