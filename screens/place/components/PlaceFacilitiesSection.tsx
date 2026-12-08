import React from 'react';
import { View } from 'react-native';

import { AppIcon } from '@/components/primitives/AppIcon';
import { AppSection } from '@/components/primitives/AppSection';
import { AppText } from '@/components/primitives/AppText';
import { getFacilityIcon } from '../utils';

interface PlaceFacilitiesSectionProps {
  facilities: any[];
}

export function PlaceFacilitiesSection({ facilities }: PlaceFacilitiesSectionProps) {
  if (facilities.length === 0) return null;
  return (
    <AppSection title="Facilities">
      <View className="flex-row flex-wrap gap-3">
        {facilities.map((facility: any) => (
          <View
            key={facility.id}
            className="min-w-[28%] flex-1 items-center gap-2 rounded-2xl bg-surface-subtle p-3"
          >
            <View className="h-10 w-10 items-center justify-center rounded-full bg-surface">
              <AppIcon Icon={getFacilityIcon(facility.name)} size="sm" color="accent" />
            </View>
            <AppText variant="label-sm" color="muted">
              {facility.name}
            </AppText>
          </View>
        ))}
      </View>
    </AppSection>
  );
}
