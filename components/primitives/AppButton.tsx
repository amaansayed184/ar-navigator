import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
  type PressableProps,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Colors } from '@/constants/colors';
import { Theme } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type AppButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type AppButtonSize = 'sm' | 'md' | 'lg';

export interface AppButtonProps extends Omit<PressableProps, 'style' | 'className'> {
  variant?: AppButtonVariant;
  size?: AppButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  children: React.ReactNode;
  style?: ViewStyle;
}

export function AppButton({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  disabled,
  onPress,
  children,
  style,
  ...props
}: AppButtonProps) {
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];

  const scale = useSharedValue(1);
  const isInert = disabled || loading;

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: scale.value }],
    };
  });

  const handlePressIn = (e: any) => {
    if (!isInert) {
      scale.value = withTiming(0.96, { duration: Theme.animation.duration.fast });
      // Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    if (props.onPressIn) props.onPressIn(e);
  };

  const handlePressOut = (e: any) => {
    if (!isInert) {
      scale.value = withTiming(1, { duration: Theme.animation.duration.fast });
    }
    if (props.onPressOut) props.onPressOut(e);
  };

  const { containerStyle, textStyle, spinnerColor } = useMemo(() => {
    let bg: string = palette.primary;
    let border: string = 'transparent';
    let textCol: string = palette.onPrimary;

    switch (variant) {
      case 'primary':
        bg = palette.primary;
        textCol = palette.onPrimary;
        break;
      case 'secondary':
        bg = palette.surface;
        border = palette.outline;
        textCol = palette.onSurface;
        break;
      case 'ghost':
        bg = 'transparent';
        textCol = palette.primary;
        break;
      case 'danger':
        bg = palette.error;
        textCol = palette.onPrimary;
        break;
    }

    let px: number = Theme.spacing.lg;
    let py: number = Theme.spacing.md;
    let radius: number = Theme.radius.sm;
    let fontSize: number = 16;

    switch (size) {
      case 'sm':
        px = Theme.spacing.md;
        py = Theme.spacing.sm;
        radius = Theme.radius.xs;
        fontSize = 14;
        break;
      case 'md':
        px = Theme.spacing.lg;
        py = Theme.spacing.md;
        radius = Theme.radius.sm;
        fontSize = 16;
        break;
      case 'lg':
        px = Theme.spacing.xl;
        py = Theme.spacing.lg;
        radius = Theme.radius.md;
        fontSize = 18;
        break;
    }

    return {
      containerStyle: {
        backgroundColor: bg,
        borderColor: border,
        borderWidth: variant === 'secondary' ? 1 : 0,
        paddingHorizontal: px,
        paddingVertical: py,
        borderRadius: radius,
        flexDirection: 'row' as const,
        justifyContent: 'center' as const,
        alignItems: 'center' as const,
        alignSelf: fullWidth ? 'auto' : ('flex-start' as const),
        width: fullWidth ? '100%' : undefined,
        flexShrink: 0,
        gap: Theme.spacing.sm,
        opacity: isInert ? 0.5 : 1,
      },
      textStyle: {
        color: textCol,
        fontWeight: '600' as const,
        fontSize,
        fontFamily: 'Inter',
      },
      spinnerColor: textCol,
    };
  }, [variant, size, fullWidth, palette, isInert]);

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={isInert}
      style={[containerStyle, animatedStyle, style]}
      {...props}
    >
      {loading ? (
        <ActivityIndicator size="small" color={spinnerColor} />
      ) : (
        <>
          {leftIcon && <View>{leftIcon}</View>}
          <Text style={textStyle} numberOfLines={1}>
            {children}
          </Text>
          {rightIcon && <View>{rightIcon}</View>}
        </>
      )}
    </AnimatedPressable>
  );
}
