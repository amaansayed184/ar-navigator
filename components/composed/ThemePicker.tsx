import React from 'react';
import { View } from 'react-native';

import { LoadingState } from '@/components/primitives/LoadingState';
import { useThemes } from '@/hooks/useMeta';
import type { Theme } from '@/types/api';
import { ThemeChip } from './ThemeChip';

interface ThemePickerProps {
  selected: string[];
  onToggle: (themeId: string) => void;
}

// Multi-select theme chip grid — shared by Onboarding and Profile > Preferences.
// "Smart" like the app's other composed components (PlaceCard, RecoCard, etc.):
// fetches its own theme list so neither caller needs to wire that up separately.
export function ThemePicker({ selected, onToggle }: ThemePickerProps) {
  const { data: themesRes, isLoading } = useThemes();
  const themes: Theme[] = themesRes?.data ?? [];

  if (isLoading) {
    return <LoadingState label="Loading themes..." />;
  }

  return (
    <View className="flex-row flex-wrap gap-sm">
      {themes.map((theme) => (
        <ThemeChip
          key={theme.id}
          theme={theme}
          selected={selected.includes(theme.id)}
          onPress={() => onToggle(theme.id)}
        />
      ))}
    </View>
  );
}
