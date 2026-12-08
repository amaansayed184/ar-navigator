import React from 'react';
import {
  IconBookmark,
  IconBookmarkFilled,
  IconClock,
  IconMapPin,
  IconSparkles,
} from '@tabler/icons-react-native';
import { Image } from 'expo-image';
import { TouchableOpacity as SheetTouchableOpacity } from '@gorhom/bottom-sheet';
import * as Haptics from 'expo-haptics';
import { View, TouchableOpacity, type GestureResponderEvent } from 'react-native';

import { AppCard } from '@/components/primitives/AppCard';
import { AppIcon } from '@/components/primitives/AppIcon';
import { AppText } from '@/components/primitives/AppText';
import { Colors } from '@/constants/colors';
import { DEFAULT_BLURHASH } from '@/constants/blurhash';
import { useAppTheme } from '@/context/ThemeContext';
import { useSavePlace, useSavedPlaces, useUnsavePlace } from '@/hooks/useSavedPlaces';
import { useSavedStore } from '@/store/savedStore';
import type { Place, PlaceMedia, Theme } from '@/types/api';

import { BadgeRow } from './BadgeRow';
import { PriceIndicator } from './PriceIndicator';
import { RatingRow } from './RatingRow';
import { ThemeChip } from './ThemeChip';

interface RecoCardProps {
  place: Place & {
    distance?: number;
    thumbnail?: string | null;
    media?: Partial<PlaceMedia>[];
    category_name?: string | null;
  };
  matchScore: number;
  matchingThemes?: { theme: Theme; score: number }[];
  onPress?: () => void;
  inBottomSheet?: boolean;
}

function formatDistance(meters?: number): string | null {
  if (meters == null) return null;
  return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`;
}

export function RecoCard({
  place,
  matchScore,
  matchingThemes = [],
  onPress,
  inBottomSheet = false,
}: RecoCardProps) {
  const BookmarkTouchable = inBottomSheet ? SheetTouchableOpacity : TouchableOpacity;
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];

  // Optimistic save state
  const { data: savedPlacesResponse } = useSavedPlaces();
  const savedPlaces = savedPlacesResponse?.data?.data ?? [];
  const isInitiallySaved =
    !!(place as any).saved_place_id ||
    savedPlaces.some((p: any) => p.id === place.id || p.place_id === place.id);
  const globalSavedState = useSavedStore((s) => s.savedPlaceIds[place.id]);
  const isSaved = globalSavedState !== undefined ? globalSavedState : isInitiallySaved;
  const toggleSaved = useSavedStore((s) => s.toggleSaved);

  const saveMutation = useSavePlace();
  const unsaveMutation = useUnsavePlace();

  const handleSaveToggle = (event: GestureResponderEvent) => {
    event.stopPropagation();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const nextState = !isSaved;
    toggleSaved(place.id, nextState);
    if (!nextState) {
      unsaveMutation.mutate(place.id);
    } else {
      saveMutation.mutate(place.id);
    }
  };

  const thumbnail =
    place.thumbnail ?? place.media?.[0]?.url ?? place.media?.[0]?.public_url ?? null;
  const distance = formatDistance(place.distance);
  const rating = Number(place.metadata?.average_rating ?? place.google_rating ?? 0) || 0;
  const reviewCount = Number(place.metadata?.review_count ?? place.google_review_count ?? 0) || 0;
  const categoryLabel = place.category_name ?? 'Location';
  const duration =
    place.metadata?.visit_duration_min && place.metadata.visit_duration_max
      ? `${place.metadata.visit_duration_min}-${place.metadata.visit_duration_max} min`
      : null;

  return (
    <AppCard onPress={onPress} inBottomSheet={inBottomSheet}>
      <View className="flex-col">
        <View className="relative h-56 w-full overflow-hidden bg-surface-subtle">
          {thumbnail ? (
            <Image
              source={{ uri: thumbnail }}
              style={{ width: '100%', height: '100%' }}
              contentFit="cover"
              placeholder={{ blurhash: DEFAULT_BLURHASH }}
              transition={200}
            />
          ) : (
            <View className="flex-1 items-center justify-center">
              <IconMapPin size={40} color={palette.onSurfaceMuted} />
            </View>
          )}

          <View className="absolute left-md top-md">
            <BadgeRow
              isHiddenGem={place.metadata?.hidden_gem}
              isVerified={place.metadata?.verified}
            />
          </View>

          <View className="elevation-sm absolute right-md top-md flex-row items-center gap-xs rounded-full bg-secondary px-md py-sm shadow-sm">
            <AppIcon Icon={IconSparkles} size="sm" color="inverse" />
            <AppText variant="label-sm" color="inverse">
              {Math.round(matchScore * 100)}% Match
            </AppText>
          </View>

          <BookmarkTouchable
            activeOpacity={0.8}
            onPress={handleSaveToggle}
            className="elevation-md absolute bottom-md right-md h-10 w-10 items-center justify-center rounded-full bg-surface-raised shadow-md"
          >
            <AppIcon
              Icon={isSaved ? IconBookmarkFilled : IconBookmark}
              size="md"
              color={isSaved ? 'accent' : 'muted'}
            />
          </BookmarkTouchable>
        </View>

        <View className="gap-md p-md">
          <View className="flex-col gap-1">
            <AppText variant="title-md" numberOfLines={2}>
              {place.name}
            </AppText>

            <View className="flex-row flex-wrap items-center gap-2">
              <RatingRow rating={rating} count={reviewCount} />
              <AppText variant="label-sm" color="muted">
                •
              </AppText>
              <AppText variant="label-sm" color="muted" numberOfLines={1}>
                {categoryLabel}
              </AppText>
              {distance && (
                <>
                  <AppText variant="label-sm" color="muted">
                    •
                  </AppText>
                  <AppText variant="label-sm" color="muted">
                    {distance}
                  </AppText>
                </>
              )}
              {place.price_level != null && (
                <>
                  <AppText variant="label-sm" color="muted">
                    •
                  </AppText>
                  <PriceIndicator level={place.price_level} />
                </>
              )}
              {duration && (
                <>
                  <AppText variant="label-sm" color="muted">
                    •
                  </AppText>
                  <View className="flex-row items-center gap-xs">
                    <AppIcon Icon={IconClock} size="sm" color="muted" />
                    <AppText variant="label-sm" color="muted">
                      {duration}
                    </AppText>
                  </View>
                </>
              )}
            </View>
          </View>

          {matchingThemes.length > 0 && (
            <View className="flex-row flex-wrap items-center gap-sm border-t border-outline pt-md">
              <AppText variant="label-sm" color="muted">
                Matched by
              </AppText>
              {matchingThemes.slice(0, 2).map((t) => (
                <ThemeChip key={t.theme.id} theme={t.theme} score={t.score} />
              ))}
            </View>
          )}
        </View>
      </View>
    </AppCard>
  );
}
