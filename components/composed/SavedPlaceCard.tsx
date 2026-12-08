import React from 'react';
import { View } from 'react-native';
// The default `Swipeable` export from 'react-native-gesture-handler' is the
// legacy implementation driven by the JS-thread `Animated` API — it noticeably
// lags on a FlashList grid. `ReanimatedSwipeable` runs the drag on the UI
// thread via react-native-reanimated, same as the rest of this app's motion.
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import * as Haptics from 'expo-haptics';
import { IconCheck, IconTrash } from '@tabler/icons-react-native';

import { PlaceCard } from '@/components/composed/PlaceCard';
import { AppIcon } from '@/components/primitives/AppIcon';
import { Colors } from '@/constants/colors';
import { useAppTheme } from '@/context/ThemeContext';
import { useUnsavePlace } from '@/hooks/useSavedPlaces';
import type { Place } from '@/types/api';

function SelectOverlay({ selected }: { selected: boolean }) {
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];
  return (
    <View
      className="absolute left-2 top-2 z-10 h-6 w-6 items-center justify-center rounded-md"
      style={{
        backgroundColor: selected ? palette.primary : palette.surface,
        borderWidth: 1,
        borderColor: palette.outline,
      }}
    >
      {selected && <AppIcon Icon={IconCheck} size="sm" color="inverse" />}
    </View>
  );
}

interface SavedPlaceCardProps {
  place: Place;
  selectMode: boolean;
  selected: boolean;
  onPress: () => void;
  onToggleSelect: () => void;
}

/**
 * Grid card for the Saved screen. Outside select mode, swipe-right reveals a
 * delete action (unsave). In select mode, swipe is disabled — tap toggles
 * selection instead, since a Swipeable's pan gesture would otherwise fight
 * multi-select taps — and a checkbox overlay replaces the swipe affordance.
 */
export function SavedPlaceCard({
  place,
  selectMode,
  selected,
  onPress,
  onToggleSelect,
}: SavedPlaceCardProps) {
  const { mutate: unsavePlace } = useUnsavePlace();
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];

  const handleUnsave = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    unsavePlace(place.id);
  };

  const renderRightActions = () => (
    <View
      style={{ backgroundColor: palette.error }}
      className="w-20 items-center justify-center rounded-2xl"
    >
      <AppIcon Icon={IconTrash} size="md" color="inverse" />
    </View>
  );

  const card = (
    <View className="relative">
      {selectMode && <SelectOverlay selected={selected} />}
      <PlaceCard place={place} variant="grid" onPress={selectMode ? onToggleSelect : onPress} />
    </View>
  );

  if (selectMode) {
    return <View className="px-2">{card}</View>;
  }

  return (
    <View className="px-2">
      <Swipeable
        renderRightActions={renderRightActions}
        onSwipeableOpen={(direction) => {
          if (direction === 'right') {
            handleUnsave();
          }
        }}
        overshootRight={false}
      >
        {card}
      </Swipeable>
    </View>
  );
}
