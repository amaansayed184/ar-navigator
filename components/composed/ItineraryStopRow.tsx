import React from 'react';
import { Pressable, View } from 'react-native';
import { IconX } from '@tabler/icons-react-native';

import { PlaceCard } from '@/components/composed/PlaceCard';
import { AppIcon } from '@/components/primitives/AppIcon';
import { AppText } from '@/components/primitives/AppText';
import { Colors } from '@/constants/colors';
import { useAppTheme } from '@/context/ThemeContext';
import type { Place } from '@/types/api';

interface ItineraryStopRowProps {
  place: Place;
  index: number;
  onPress?: () => void;
  onRemove?: () => void;
  removing?: boolean;
}

/** A single stop in an itinerary's stop list — numbered, tappable to view the
 * place, with an optional remove action. Shared by the manual-create flow and
 * the itinerary detail screen. */
export function ItineraryStopRow({
  place,
  index,
  onPress,
  onRemove,
  removing,
}: ItineraryStopRowProps) {
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];

  return (
    <View className="flex-row items-center gap-2" style={{ opacity: removing ? 0.5 : 1 }}>
      <View
        className="h-6 w-6 items-center justify-center rounded-full"
        style={{ backgroundColor: palette.surfaceSubtle }}
      >
        <AppText variant="label-sm" color="muted">
          {index + 1}
        </AppText>
      </View>
      <View className="flex-1">
        <PlaceCard place={place} variant="list" onPress={onPress} />
      </View>
      {onRemove && (
        <Pressable onPress={onRemove} disabled={removing} hitSlop={8} className="p-1">
          <AppIcon Icon={IconX} size="sm" color="muted" />
        </Pressable>
      )}
    </View>
  );
}
