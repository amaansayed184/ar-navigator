import {
  IconBed,
  IconBuildingMonument,
  IconBuildingStore,
  IconChevronRight,
  IconCoffee,
  IconMapPin,
  IconMovie,
  IconPalette,
  IconTrain,
} from '@tabler/icons-react-native';
import * as Haptics from 'expo-haptics';
import type React from 'react';
import { View } from 'react-native';

import { AppCard } from '@/components/primitives/AppCard';
import { AppIcon, type TablerIconProps } from '@/components/primitives/AppIcon';
import { AppText } from '@/components/primitives/AppText';
import { Colors } from '@/constants/colors';
import { useAppTheme } from '@/context/ThemeContext';
import type { Place } from '@/types/navigation';
import { formatDistance } from '@/utils/format';

function categoryIcon(category?: string | null): React.ComponentType<TablerIconProps> {
  switch (category) {
    case 'monument':
    case 'museum':
    case 'attraction':
    case 'memorial':
      return IconBuildingMonument;
    case 'hotel':
    case 'guest_house':
      return IconBed;
    case 'cinema':
    case 'theatre':
      return IconMovie;
    case 'gallery':
    case 'arts_centre':
      return IconPalette;
    case 'station':
    case 'railway':
      return IconTrain;
    case 'mall':
    case 'supermarket':
    case 'department_store':
      return IconBuildingStore;
    case 'cafe':
    case 'restaurant':
    case 'fast_food':
      return IconCoffee;
    default:
      return IconMapPin;
  }
}

interface DestinationRowProps {
  place: Place;
  /** straight-line distance from the user, if known */
  distanceMeters?: number | null;
  onPress: () => void;
}

/** List row for a destination — same card language as mobile-app's PlaceCard (list variant). */
export function DestinationRow({ place, distanceMeters, onPress }: DestinationRowProps) {
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];
  return (
    <AppCard
      variant="default"
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
      style={{ padding: 12 }}
    >
      <View className="flex-row items-center gap-md">
        <View
          className="h-11 w-11 items-center justify-center rounded-md"
          style={{ backgroundColor: palette.surfaceSubtle }}
        >
          <AppIcon Icon={categoryIcon(place.category)} color="accent" />
        </View>
        <View className="flex-1 gap-xs">
          <AppText variant="title-sm" numberOfLines={1}>
            {place.name}
          </AppText>
          {!!place.address && (
            <AppText variant="body-sm" color="muted" numberOfLines={1}>
              {place.address}
            </AppText>
          )}
        </View>
        {distanceMeters != null && (
          <AppText variant="label-md" color="muted">
            {formatDistance(distanceMeters)}
          </AppText>
        )}
        <AppIcon Icon={IconChevronRight} size="sm" color="muted" />
      </View>
    </AppCard>
  );
}
