import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { Colors } from '@/constants/colors';
import { Theme } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';

export type AppBadgeVariant = 'gem' | 'verified' | 'family' | 'accessible' | 'default';

export interface AppBadgeProps {
  label: string;
  variant?: AppBadgeVariant;
  icon?: React.ReactNode;
}

export function AppBadge({ label, variant = 'default', icon }: AppBadgeProps) {
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];

  const { bg, textCol, border } = useMemo(() => {
    let bg: string = palette.surface;
    let textCol: string = palette.onSurface;
    let border: string = 'transparent';

    switch (variant) {
      case 'gem':
        bg = palette.primary;
        textCol = palette.onPrimary;
        break;
      case 'verified':
        bg = palette.success;
        textCol = palette.onPrimary;
        break;
      case 'family':
        bg = palette.surfaceRaised;
        textCol = palette.onSurface;
        break;
      case 'accessible':
        bg = palette.surfaceSubtle;
        textCol = palette.onSurfaceMuted;
        break;
      default:
        bg = palette.surface;
        textCol = palette.onSurface;
        border = palette.outline;
        break;
    }

    return { bg, textCol, border };
  }, [variant, palette]);

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        flexShrink: 0,
        backgroundColor: bg,
        paddingHorizontal: Theme.spacing.sm,
        paddingVertical: Theme.spacing.xs,
        borderRadius: Theme.radius.full,
        gap: Theme.spacing.xs,
        borderWidth: variant === 'default' ? 1 : 0,
        borderColor: border,
      }}
    >
      {icon && <View>{icon}</View>}
      <Text
        numberOfLines={1}
        style={{
          color: textCol,
          fontSize: 11,
          fontWeight: '700',
          fontFamily: 'Inter',
          textTransform: 'uppercase',
          letterSpacing: 0.5,
        }}
      >
        {label}
      </Text>
    </View>
  );
}
