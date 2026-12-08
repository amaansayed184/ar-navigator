import React from 'react';
import { View } from 'react-native';

import { AppSection } from '@/components/primitives/AppSection';
import { ThemeChip } from '@/components/composed/ThemeChip';

interface PlaceThemesSectionProps {
  themes: any[];
  onThemePress: (theme: any) => void;
}

export function PlaceThemesSection({ themes, onThemePress }: PlaceThemesSectionProps) {
  if (themes.length === 0) return null;
  return (
    <AppSection title="Why It Matches">
      <View className="flex-row flex-wrap gap-sm">
        {themes.map((theme: any) => (
          <ThemeChip
            key={theme.id}
            theme={theme}
            score={theme.strength ?? 5}
            onPress={() => onThemePress(theme)}
          />
        ))}
      </View>
    </AppSection>
  );
}
