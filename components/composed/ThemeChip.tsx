import React from 'react';
import { AppChip } from '@/components/primitives/AppChip';
import type { Theme } from '@/types/api';
import { AppThemeIcon } from './ThemeIcon';

interface ThemeChipProps {
  theme: Theme;
  score?: number; // Optional 0-1 match score
  selected?: boolean;
  onPress?: () => void;
}

export function ThemeChip({ theme, score, selected = false, onPress }: ThemeChipProps) {
  // DB stores strength as 0–10; ThemeChip expects 0–1
  const normalizedScore = score != null ? Math.min(Math.max(score, 0), 10) / 10 : null;
  const displayLabel =
    normalizedScore != null
      ? `${theme.name} • ${Math.round(normalizedScore * 100)}%`
      : `${theme.name}`;

  return (
    <AppChip
      label={displayLabel}
      variant={onPress ? 'filter' : 'tag'}
      active={selected}
      onPress={onPress}
      leftIcon={
        <AppThemeIcon slug={theme.slug || ''} size="sm" color={selected ? 'inverse' : 'default'} />
      }
    />
  );
}
