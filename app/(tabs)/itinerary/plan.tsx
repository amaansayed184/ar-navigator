import React, { useMemo, useState } from 'react';
import { View, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useBottomTabBarHeight } from 'expo-router/js-tabs';
import { IconArrowLeft, IconWand } from '@tabler/icons-react-native';
import * as Haptics from 'expo-haptics';
import LottieView from 'lottie-react-native';
import dayjs from 'dayjs';
import * as Location from 'expo-location';

import { AppScreen } from '@/components/primitives/AppScreen';
import { AppText } from '@/components/primitives/AppText';
import { AppButton } from '@/components/primitives/AppButton';
import { AppIcon } from '@/components/primitives/AppIcon';
import { AppInput } from '@/components/primitives/AppInput';
import { AppChip } from '@/components/primitives/AppChip';
import { ThemePicker } from '@/components/composed/ThemePicker';
import { ItineraryStopRow } from '@/components/composed/ItineraryStopRow';
import { useThemes } from '@/hooks/useMeta';
import { useHideTabBar } from '@/hooks/useHideTabBar';
import { useGenerateItinerary } from '@/hooks/useRecommendations';
import { useCreateItinerary, useCreateItineraryWithPlaces } from '@/hooks/useItineraries';
import { usePlacesByIds } from '@/hooks/usePlaces';
import type { ItineraryPace } from '@/types/api';

const PACE_OPTIONS: { label: string; value: ItineraryPace }[] = [
  { label: 'Relaxed', value: 'relaxed' },
  { label: 'Medium', value: 'medium' },
  { label: 'Fast', value: 'fast' },
];

// The single entry point for planning a trip — AI-first: answer a few quick
// questions, get a generated draft, then refine it on the itinerary detail
// screen (which already supports editing title/date/pace and adding/removing
// stops). There's deliberately no separate "start from a blank form" nav
// entry — that would just be two ways to reach the same editable screen.
//
// Seeded from Saved's bulk "Add to itinerary" action (?placeIds=...), AI
// generation doesn't support pinning required stops, so that case skips
// straight to creating the trip with those places instead of offering it.
export default function PlanTripScreen() {
  useHideTabBar();
  const router = useRouter();
  const tabBarHeight = useBottomTabBarHeight();
  const { placeIds } = useLocalSearchParams<{ placeIds?: string }>();

  const seedIds = useMemo(() => (placeIds ? placeIds.split(',').filter(Boolean) : []), [placeIds]);
  const seedResults = usePlacesByIds(seedIds);
  const seedPlaces = useMemo(
    () => seedResults.map((r) => r.data?.data).filter((p): p is NonNullable<typeof p> => !!p),
    [seedResults],
  );
  const isSeeded = seedIds.length > 0;

  const { data: themesRes } = useThemes();
  const themes = themesRes?.data ?? [];

  const generateMutation = useGenerateItinerary();
  const createMutation = useCreateItinerary();
  const createWithPlacesMutation = useCreateItineraryWithPlaces();

  const [pace, setPace] = useState<ItineraryPace>('medium');
  const [selectedThemes, setSelectedThemes] = useState<string[]>([]);
  const [area, setArea] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const toggleTheme = (themeId: string) => {
    Haptics.selectionAsync();
    setSelectedThemes((prev) =>
      prev.includes(themeId) ? prev.filter((id) => id !== themeId) : [...prev, themeId],
    );
  };

  const handleGenerate = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    setIsGenerating(true);

    try {
      let lat = 19.1071;
      let lng = 72.8371;

      if (process.env.EXPO_PUBLIC_MOCK_LOCATION === 'true') {
        lat = process.env.EXPO_PUBLIC_MOCK_LAT ? parseFloat(process.env.EXPO_PUBLIC_MOCK_LAT) : lat;
        lng = process.env.EXPO_PUBLIC_MOCK_LNG ? parseFloat(process.env.EXPO_PUBLIC_MOCK_LNG) : lng;
      } else {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const location = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          lat = location.coords.latitude;
          lng = location.coords.longitude;
        }
      }

      const themeNames = selectedThemes
        .map((id) => themes.find((t: any) => t.id === id)?.name)
        .filter(Boolean);

      const areaClause = area.trim() ? ` Starting near ${area.trim()}.` : '';
      const query = `Create a ${pace}-paced itinerary for me for today starting soon.${areaClause} I am interested in: ${themeNames.length > 0 ? themeNames.join(', ') : 'general sightseeing'}.`;

      const result = await generateMutation.mutateAsync({
        query,
        location: { lat, lng },
        clientLocalTime: dayjs().toISOString(),
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setIsGenerating(false);

      if (result.data?.itinerary?.id) {
        router.replace(`/(tabs)/itinerary/${result.data.itinerary.id}`);
      } else {
        router.back();
      }
    } catch {
      setIsGenerating(false);
      Alert.alert('Error', 'Failed to generate itinerary. Please try again.');
    }
  };

  const handleSkip = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      if (isSeeded) {
        const result = await createWithPlacesMutation.mutateAsync({
          title: 'New Trip',
          duration_minutes: 480,
          pace,
          places: seedPlaces.map((place, index) => ({ place_id: place.id, sequence: index + 1 })),
        });
        if (result.data?.id) router.replace(`/(tabs)/itinerary/${result.data.id}`);
      } else {
        const result = await createMutation.mutateAsync({
          title: 'New Trip',
          duration_minutes: 480,
          pace,
        });
        if (result.data?.id) router.replace(`/(tabs)/itinerary/${result.data.id}`);
      }
    } catch {
      Alert.alert('Error', 'Could not start your trip. Please try again.');
    }
  };

  const isSkipping = createMutation.isPending || createWithPlacesMutation.isPending;

  if (isGenerating) {
    return (
      <AppScreen>
        <View className="flex-1 items-center justify-center px-xl">
          <LottieView
            source={require('@/assets/animations/loading-sparkle.json')}
            autoPlay
            loop
            style={{ width: 150, height: 150, marginBottom: 16 }}
          />
          <AppText variant="title-md">Building your day...</AppText>
          <View className="mt-sm">
            <AppText variant="body-md" color="muted">
              Our AI is crafting the perfect schedule based on your preferences.
            </AppText>
          </View>
        </View>
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="flex-row items-center justify-between px-md py-md">
        <TouchableOpacity
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-full bg-surface shadow-sm"
        >
          <AppIcon Icon={IconArrowLeft} size="md" color="default" />
        </TouchableOpacity>
        <AppText variant="title-md">{isSeeded ? 'New trip from Saved' : 'Plan a Trip'}</AppText>
        <View className="h-10 w-10" />
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 180, gap: 24 }}>
        {isSeeded && (
          <View className="gap-sm">
            <AppText variant="title-sm">
              {seedPlaces.length} place{seedPlaces.length === 1 ? '' : 's'} from Saved
            </AppText>
            <View className="gap-sm">
              {seedPlaces.map((place, index) => (
                <ItineraryStopRow key={place.id} place={place} index={index} />
              ))}
            </View>
          </View>
        )}

        <View className="gap-sm">
          <AppText variant="title-sm">Pace</AppText>
          <View className="flex-row gap-sm">
            {PACE_OPTIONS.map((opt) => (
              <AppChip
                key={opt.value}
                label={opt.label}
                variant="filter"
                active={pace === opt.value}
                onPress={() => {
                  Haptics.selectionAsync();
                  setPace(opt.value);
                }}
              />
            ))}
          </View>
        </View>

        {!isSeeded && (
          <>
            <AppInput
              label="Starting area"
              placeholder="e.g. Bandra (optional)"
              value={area}
              onChangeText={setArea}
            />

            <View className="gap-sm">
              <AppText variant="title-sm">What are you interested in?</AppText>
              <ThemePicker selected={selectedThemes} onToggle={toggleTheme} />
            </View>
          </>
        )}
      </ScrollView>

      <View
        className="absolute left-0 right-0 gap-sm border-t border-surface-raised bg-surface p-md pb-md"
        style={{ bottom: tabBarHeight }}
      >
        {isSeeded ? (
          <AppButton
            variant="primary"
            size="lg"
            fullWidth
            loading={isSkipping}
            onPress={handleSkip}
          >
            Create trip
          </AppButton>
        ) : (
          <>
            <AppButton
              leftIcon={<AppIcon Icon={IconWand} size="sm" color="inverse" />}
              onPress={handleGenerate}
              variant="primary"
              size="lg"
              fullWidth
            >
              Generate itinerary
            </AppButton>
            <AppButton
              variant="ghost"
              size="sm"
              loading={isSkipping}
              onPress={handleSkip}
              fullWidth
            >
              Skip — start blank
            </AppButton>
          </>
        )}
      </View>
    </AppScreen>
  );
}
