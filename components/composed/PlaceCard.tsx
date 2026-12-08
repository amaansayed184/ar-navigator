import {
  IconBookmark,
  IconBookmarkFilled,
  IconClock,
  IconMapPin,
  IconStarFilled,
} from '@tabler/icons-react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import React, { useCallback } from 'react';
import { View, Pressable, type GestureResponderEvent } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { AppIcon } from '@/components/primitives/AppIcon';
import { AppText } from '@/components/primitives/AppText';
import { Colors } from '@/constants/colors';
import { DEFAULT_BLURHASH } from '@/constants/blurhash';
import { useAppTheme } from '@/context/ThemeContext';
import { useSavePlace, useSavedPlaces, useUnsavePlace } from '@/hooks/useSavedPlaces';
import { useSavedStore } from '@/store/savedStore';
import type { Place, PlaceMedia } from '@/types/api';

interface PlaceCardProps {
  place: Place & {
    distance?: number;
    thumbnail?: string | null;
    media?: Partial<PlaceMedia>[];
    category_name?: string | null;
  };
  variant?: 'list' | 'featured' | 'grid';
  onPress?: () => void;
}

function formatDistance(meters?: number): string | null {
  if (meters == null) return null;
  return meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toFixed(1)} km`;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function PlaceCard({ place, variant = 'list', onPress }: PlaceCardProps) {
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];

  // ─── Optimistic save state ───────────────────────────────────────────────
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

  // ─── Animations ────────────────────────────────────────────────────────
  const scale = useSharedValue(1);
  const bookmarkScale = useSharedValue(1);

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const bookmarkAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bookmarkScale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withTiming(0.97, { duration: 100 });
  };
  const handlePressOut = () => {
    scale.value = withTiming(1, { duration: 150 });
  };

  const handleSaveToggle = useCallback(
    (event: GestureResponderEvent) => {
      event.stopPropagation();
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      bookmarkScale.value = withSpring(0.8, {}, () => {
        bookmarkScale.value = withSpring(1);
      });
      const nextState = !isSaved;
      toggleSaved(place.id, nextState);
      if (!nextState) {
        // If we are in the saved list, `place.id` might be the saved_place id,
        // but `unsaveMutation` takes `place.id` properly handled in our backend updates.
        unsaveMutation.mutate(place.id);
      } else {
        saveMutation.mutate(place.id);
      }
    },
    [isSaved, place.id, saveMutation, unsaveMutation, bookmarkScale, toggleSaved],
  );

  // ─── Data parsing ───────────────────────────────────────────────────────
  const thumbnail =
    place.thumbnail ?? place.media?.[0]?.url ?? place.media?.[0]?.public_url ?? null;
  const distance = formatDistance(place.distance);
  const rating = Number(place.metadata?.average_rating ?? place.google_rating ?? 0) || 0;
  const categoryLabel = place.category_name ?? 'Location';
  const price = place.price_level != null ? '₹'.repeat(place.price_level) : null;
  const duration =
    place.metadata?.visit_duration_min && place.metadata.visit_duration_max
      ? `${place.metadata.visit_duration_min}-${place.metadata.visit_duration_max}m`
      : null;

  // ─── Shared Components ──────────────────────────────────────────────────
  const FloatingBookmark = () => (
    <Pressable
      onPress={handleSaveToggle}
      className="elevation-sm absolute right-3 top-3 z-10 h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm"
      style={{
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      }}
    >
      <Animated.View style={bookmarkAnimatedStyle}>
        <AppIcon
          Icon={isSaved ? IconBookmarkFilled : IconBookmark}
          size="md"
          color={isSaved ? 'accent' : 'default'}
        />
      </Animated.View>
    </Pressable>
  );

  const GlassRating = () => (
    <View className="absolute bottom-3 left-3 z-10 flex-row items-center gap-1 rounded-full bg-black/60 px-2 py-1 backdrop-blur-md">
      <AppIcon Icon={IconStarFilled} size="sm" color="inverse" />
      <AppText variant="label-sm" color="inverse">
        {rating > 0 ? rating.toFixed(1) : 'New'}
      </AppText>
    </View>
  );

  const GradientOverlay = () => (
    <View
      className="absolute bottom-0 h-1/2 w-full"
      style={{
        backgroundColor: 'rgba(0,0,0,0.2)', // Simple overlay until expo-linear-gradient is added if needed
      }}
    />
  );

  // ─── Grid Variant (2 columns) ───────────────────────────────────────────
  if (variant === 'grid') {
    return (
      <AnimatedPressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[cardAnimatedStyle]}
        className="mb-4"
      >
        <View className="gap-2">
          {/* Image Container */}
          <View
            className="w-full overflow-hidden rounded-2xl bg-surface-subtle"
            style={{ aspectRatio: 4 / 5 }}
          >
            {thumbnail ? (
              <Image
                source={{ uri: thumbnail }}
                style={{ width: '100%', height: '100%' }}
                contentFit="cover"
                transition={200}
                placeholder={{ blurhash: DEFAULT_BLURHASH }}
              />
            ) : (
              <View className="flex-1 items-center justify-center bg-surface-subtle">
                <AppIcon Icon={IconMapPin} size="lg" color="muted" />
              </View>
            )}
            <GradientOverlay />
            <FloatingBookmark />
            <GlassRating />
          </View>

          {/* Details */}
          <View className="px-1">
            <AppText variant="title-sm" numberOfLines={1}>
              {place.name}
            </AppText>
            <View className="mt-0.5 flex-row items-center gap-1">
              <AppText variant="label-sm" color="muted" numberOfLines={1}>
                {categoryLabel} {distance ? `• ${distance}` : ''}
              </AppText>
            </View>
            {duration && (
              <View className="mt-1">
                <AppText variant="label-sm" color="muted">
                  {duration} {place.metadata?.hidden_gem ? ' • ✨ Gem' : ''}
                </AppText>
              </View>
            )}
          </View>
        </View>
      </AnimatedPressable>
    );
  }

  // ─── List Variant (Horizontal) ─────────────────────────────────────────
  if (variant === 'list') {
    return (
      <AnimatedPressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[cardAnimatedStyle]}
      >
        <View className="flex-row gap-3">
          {/* Image */}
          <View
            className="overflow-hidden rounded-2xl bg-surface-subtle"
            style={{ width: 110, height: 110 }}
          >
            {thumbnail ? (
              <Image
                source={{ uri: thumbnail }}
                style={{ width: '100%', height: '100%' }}
                contentFit="cover"
                transition={200}
                placeholder={{ blurhash: DEFAULT_BLURHASH }}
              />
            ) : (
              <View className="flex-1 items-center justify-center">
                <AppIcon Icon={IconMapPin} size="md" color="muted" />
              </View>
            )}
            <GradientOverlay />
            <GlassRating />
          </View>

          {/* Details */}
          <View className="flex-1 justify-center gap-1 py-1 pr-2">
            <View className="flex-row items-start justify-between">
              <View className="flex-1">
                <AppText variant="title-sm" numberOfLines={2}>
                  {place.name}
                </AppText>
              </View>
              <Pressable onPress={handleSaveToggle} className="p-1">
                <Animated.View style={bookmarkAnimatedStyle}>
                  <AppIcon
                    Icon={isSaved ? IconBookmarkFilled : IconBookmark}
                    size="md"
                    color={isSaved ? 'accent' : 'muted'}
                  />
                </Animated.View>
              </Pressable>
            </View>
            <View className="flex-row items-center gap-1">
              <AppText variant="label-sm" color="muted" numberOfLines={1}>
                {categoryLabel} {distance ? `• ${distance}` : ''}
              </AppText>
            </View>
            <View className="mt-1 flex-row flex-wrap items-center gap-2">
              {place.metadata?.hidden_gem && (
                <View className="bg-secondary/10 rounded-full px-2 py-0.5">
                  <AppText variant="label-sm" color="accent">
                    ✨ Gem
                  </AppText>
                </View>
              )}
              {duration && (
                <View className="flex-row items-center gap-1">
                  <AppIcon Icon={IconClock} size="sm" color="muted" />
                  <AppText variant="label-sm" color="muted">
                    {duration}
                  </AppText>
                </View>
              )}
            </View>
          </View>
        </View>
      </AnimatedPressable>
    );
  }

  // ─── Featured Variant (Full width) ───────────────────────────────────────
  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        cardAnimatedStyle,
        {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.08,
          shadowRadius: 16,
          elevation: 4,
          backgroundColor: palette.background,
          borderRadius: 24,
          overflow: 'hidden',
          marginBottom: 16,
        },
      ]}
    >
      <View className="flex-col">
        {/* Image Container */}
        <View className="relative h-56 w-full overflow-hidden bg-surface-subtle">
          {thumbnail ? (
            <Image
              source={{ uri: thumbnail }}
              style={{ width: '100%', height: '100%' }}
              contentFit="cover"
              transition={200}
              placeholder={{ blurhash: DEFAULT_BLURHASH }}
            />
          ) : (
            <View className="flex-1 items-center justify-center">
              <AppIcon Icon={IconMapPin} size="lg" color="muted" />
            </View>
          )}
          <GradientOverlay />
          <FloatingBookmark />
          <GlassRating />
        </View>

        {/* Details */}
        <View className="gap-3 p-4">
          <View>
            <AppText variant="title-lg" numberOfLines={1}>
              {place.name}
            </AppText>
            <View className="mt-1 flex-row items-center gap-1">
              <AppIcon Icon={IconMapPin} size="sm" color="muted" />
              <AppText variant="label-md" color="muted" numberOfLines={1}>
                {categoryLabel} {distance ? `• ${distance}` : ''}
              </AppText>
            </View>
          </View>

          {/* Highlights / Chips Row */}
          <View className="flex-row flex-wrap items-center gap-2">
            {place.metadata?.hidden_gem && (
              <View className="rounded-full bg-secondary px-3 py-1.5">
                <AppText variant="label-sm" color="inverse">
                  ✨ Hidden Gem
                </AppText>
              </View>
            )}
            {duration && (
              <View className="flex-row items-center gap-1 rounded-full bg-surface-subtle px-3 py-1.5">
                <AppIcon Icon={IconClock} size="sm" color="default" />
                <AppText variant="label-sm" color="default">
                  {duration}
                </AppText>
              </View>
            )}
            {price && (
              <View className="rounded-full bg-surface-subtle px-3 py-1.5">
                <AppText variant="label-sm" color="default">
                  {price}
                </AppText>
              </View>
            )}
          </View>
        </View>
      </View>
    </AnimatedPressable>
  );
}
