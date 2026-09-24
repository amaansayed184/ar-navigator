import React, { useEffect, useState } from 'react';
import { TextInput, type TextInputProps, View, type ViewStyle } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Colors } from '@/constants/colors';
import { Theme } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { AppText } from './AppText';

export interface AppInputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string;
  helper?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  secure?: boolean;
  containerStyle?: ViewStyle;
  // Lets callers rendering AppInput inside a @gorhom/bottom-sheet sheet pass
  // BottomSheetTextInput instead — required there so the sheet knows an
  // input is focused and repositions itself above the keyboard; plain RN
  // TextInput doesn't register with the sheet's internal keyboard tracking.
  // Defaults to RN's TextInput for all non-sheet usage.
  inputComponent?: React.ComponentType<any>;
}

export function AppInput({
  label,
  error,
  helper,
  leftIcon,
  rightIcon,
  secure,
  containerStyle,
  onFocus,
  onBlur,
  multiline,
  inputComponent: InputComponent = TextInput,
  ...props
}: AppInputProps) {
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];
  const [isFocused, setIsFocused] = useState(false);

  const state = useSharedValue(0);

  useEffect(() => {
    state.value = withTiming(error ? 2 : isFocused ? 1 : 0, {
      duration: Theme.animation.duration.fast,
    });
  }, [error, isFocused, state]);

  const handleFocus = (e: any) => {
    setIsFocused(true);
    if (onFocus) onFocus(e);
  };

  const handleBlur = (e: any) => {
    setIsFocused(false);
    if (onBlur) onBlur(e);
  };

  const animatedBorderStyle = useAnimatedStyle(() => {
    const borderColor = interpolateColor(
      state.value,
      [0, 1, 2],
      [palette.outline, palette.primary, palette.error],
    );

    const shadowColor = interpolateColor(
      state.value,
      [0, 1, 2],
      ['transparent', palette.primary, palette.error],
    );

    return {
      borderColor,
      shadowColor,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: state.value > 0 ? 0.25 : 0,
      shadowRadius: 6,
      elevation: state.value > 0 ? 3 : 0,
    };
  });

  return (
    <View style={[{ gap: Theme.spacing.xs }, containerStyle]}>
      {label && (
        <AppText variant="label-sm" color="muted">
          {label.toUpperCase()}
        </AppText>
      )}

      <Animated.View
        style={[
          {
            flexDirection: 'row',
            alignItems: multiline ? 'flex-start' : 'center',
            backgroundColor: palette.surfaceRaised,
            borderRadius: Theme.radius.md,
            borderWidth: 1.5,
            paddingHorizontal: Theme.spacing.md,
            paddingVertical: multiline ? Theme.spacing.md : 0,
            minHeight: multiline ? 100 : 48,
            gap: Theme.spacing.sm,
          },
          animatedBorderStyle,
        ]}
      >
        {leftIcon && <View style={multiline ? { marginTop: 2 } : undefined}>{leftIcon}</View>}

        <InputComponent
          style={{
            flex: 1,
            color: palette.onSurface,
            fontSize: 16,
            fontFamily: 'Inter',
            height: multiline ? '100%' : 45,
            textAlignVertical: multiline ? 'top' : 'center',
          }}
          placeholderTextColor={palette.onSurfaceMuted}
          onFocus={handleFocus}
          onBlur={handleBlur}
          secureTextEntry={secure}
          multiline={multiline}
          {...props}
        />

        {rightIcon && <View style={multiline ? { marginTop: 2 } : undefined}>{rightIcon}</View>}
      </Animated.View>

      {error ? (
        <AppText variant="body-sm" color="error">
          {error}
        </AppText>
      ) : helper ? (
        <AppText variant="body-sm" color="muted">
          {helper}
        </AppText>
      ) : null}
    </View>
  );
}
