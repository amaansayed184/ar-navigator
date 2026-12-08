import React, { useCallback, useState } from 'react';
import { View, ScrollView, TouchableOpacity, Alert, Share } from 'react-native';
import * as ExpoLinking from 'expo-linking';
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useBottomTabBarHeight } from 'expo-router/js-tabs';

import { useNavStore } from '@/store/navStore';
import { toNavPlace } from '@/utils/navPlace';
import {
  IconArrowLeft,
  IconNavigation,
  IconShare,
  IconEdit,
  IconCheck,
  IconPlus,
  IconTrash,
  IconMapRoute,
} from '@tabler/icons-react-native';
import * as Haptics from 'expo-haptics';

import { AppScreen } from '@/components/primitives/AppScreen';
import { AppText } from '@/components/primitives/AppText';
import { AppIcon } from '@/components/primitives/AppIcon';
import { AppButton } from '@/components/primitives/AppButton';
import { LoadingState } from '@/components/primitives/LoadingState';
import { ErrorState } from '@/components/primitives/ErrorState';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ItineraryFieldsEditor } from '@/components/composed/ItineraryFieldsEditor';
import { ItineraryTimelineStop } from '@/components/composed/ItineraryTimelineStop';
import {
  useItinerary,
  useItineraryPlaces,
  useUpdateItinerary,
  useAddItineraryPlace,
  useRemoveItineraryPlace,
  useDeleteItinerary,
} from '@/hooks/useItineraries';
import { usePlacePickerStore } from '@/store/placePickerStore';
import type { ItineraryPace } from '@/types/api';
import dayjs from 'dayjs';

export default function ItineraryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const setTrip = useNavStore((s) => s.setTrip);
  const tabBarHeight = useBottomTabBarHeight();

  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editStartDate, setEditStartDate] = useState<string | undefined>(undefined);
  const [editPace, setEditPace] = useState<ItineraryPace>('medium');

  const {
    data: itineraryRes,
    isLoading: isLoadingItinerary,
    isError: isErrorItinerary,
  } = useItinerary(id!);
  const {
    data: placesRes,
    isLoading: isLoadingPlaces,
    isError: isErrorPlaces,
    refetch,
  } = useItineraryPlaces(id!);

  const itinerary = itineraryRes?.data;
  const stops = placesRes?.data ?? [];

  const updateMutation = useUpdateItinerary();
  const addPlaceMutation = useAddItineraryPlace();
  const removePlaceMutation = useRemoveItineraryPlace();
  const deleteMutation = useDeleteItinerary();

  const startEditing = () => {
    if (!itinerary) return;
    setEditTitle(itinerary.title);
    setEditStartDate(itinerary.start_date ?? undefined);
    setEditPace(itinerary.pace ?? 'medium');
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    updateMutation.mutate(
      {
        id: id!,
        data: {
          title: editTitle.trim() || itinerary!.title,
          start_date: editStartDate,
          pace: editPace,
        },
      },
      { onSuccess: () => setIsEditing(false) },
    );
  };

  // Pull the place picked from Search's selectMode each time this screen
  // regains focus — same pattern as the manual-create flow, see placePickerStore.
  useFocusEffect(
    useCallback(() => {
      const picked = usePlacePickerStore.getState().pickedPlace;
      if (picked && id) {
        const nextSequence = stops.reduce((max, s) => Math.max(max, s.sequence), 0) + 1;
        addPlaceMutation.mutate({
          itineraryId: id,
          data: { place_id: picked.id, sequence: nextSequence },
        });
        usePlacePickerStore.getState().clearPickedPlace();
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, stops]),
  );

  const handleAddStop = () => {
    router.push({
      pathname: '/(tabs)/search',
      params: { selectMode: 'true', returnTo: `/(tabs)/itinerary/${id}` },
    });
  };

  const handleRemoveStop = (placeId: string) => {
    if (!id) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    removePlaceMutation.mutate({ itineraryId: id, placeId });
  };

  const handleDeleteItinerary = () => {
    Alert.alert('Delete Itinerary', 'Are you sure you want to delete this itinerary?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          deleteMutation.mutate(id!, { onSuccess: () => router.back() });
        },
      },
    ]);
  };

  // In-app walking navigation, one leg at a time: arriving at a stop offers the next one.
  const handleStartNavigation = () => {
    const legs = stops.flatMap((s) => (s.place ? [toNavPlace(s.place)] : []));
    if (legs.length === 0) return;
    setTrip(legs);
    router.push('/nav/route');
  };

  const handlePlacePress = (placeId: string) => {
    router.push(`/place/${placeId}`);
  };

  const handleShare = async () => {
    try {
      // Was hardcoded as `tourism://...` — the app's actual configured scheme
      // (app.json) is "msiruot", so that link could never have opened the
      // app. createURL() resolves the real scheme instead of hardcoding it.
      const url = ExpoLinking.createURL(`itinerary/${id}`);
      const message = `Check out my awesome itinerary "${itinerary?.title}" on Tourism App!\n\nIt has ${stops.length} stops, including ${stops
        .map((s) => s.place?.name)
        .filter(Boolean)
        .slice(0, 3)
        .join(', ')}...`;

      await Share.share({
        message,
        url, // iOS handles URL automatically
        title: itinerary?.title,
      });
    } catch {
      Alert.alert('Error', 'Could not share itinerary');
    }
  };

  if (isLoadingItinerary || isLoadingPlaces) {
    return (
      <AppScreen>
        <LoadingState label="Loading your itinerary..." />
      </AppScreen>
    );
  }

  if (isErrorItinerary || isErrorPlaces || !itinerary) {
    return (
      <AppScreen>
        <ErrorState message="Failed to load itinerary details" onRetry={refetch} />
      </AppScreen>
    );
  }

  return (
    <AppScreen>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="z-10 border-b border-surface-raised bg-background px-md py-md">
        <View className="flex-row items-start gap-md">
          <TouchableOpacity
            onPress={() => router.back()}
            className="h-10 w-10 items-center justify-center rounded-full bg-surface shadow-sm"
          >
            <AppIcon Icon={IconArrowLeft} size="md" color="default" />
          </TouchableOpacity>

          {isEditing ? (
            <View className="flex-1 gap-md">
              <ItineraryFieldsEditor
                title={editTitle}
                onTitleChange={setEditTitle}
                startDate={editStartDate}
                onStartDateChange={setEditStartDate}
                pace={editPace}
                onPaceChange={setEditPace}
              />
              <AppButton
                variant="primary"
                size="sm"
                loading={updateMutation.isPending}
                leftIcon={<AppIcon Icon={IconCheck} size="sm" color="inverse" />}
                onPress={handleSaveEdit}
              >
                Done
              </AppButton>
            </View>
          ) : (
            <>
              <View className="flex-1">
                <AppText variant="title-md" numberOfLines={1}>
                  {itinerary.title}
                </AppText>
                <AppText variant="label-sm" color="muted">
                  {itinerary.start_date
                    ? dayjs(itinerary.start_date).format('MMMM D, YYYY')
                    : 'Flexible Date'}{' '}
                  • {stops.length} stops
                </AppText>
              </View>
              <TouchableOpacity
                onPress={startEditing}
                className="h-10 w-10 items-center justify-center rounded-full bg-surface shadow-sm"
              >
                <AppIcon Icon={IconEdit} size="md" color="default" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleShare}
                className="ml-sm h-10 w-10 items-center justify-center rounded-full bg-surface shadow-sm"
              >
                <AppIcon Icon={IconShare} size="md" color="default" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleDeleteItinerary}
                className="ml-sm h-10 w-10 items-center justify-center rounded-full bg-surface shadow-sm"
              >
                <AppIcon Icon={IconTrash} size="md" color="error" />
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 180 }}>
        {stops.length === 0 ? (
          <EmptyState
            icon={IconMapRoute}
            title="No stops yet"
            message="Add a place to start building this trip."
          />
        ) : (
          stops.map((stop, index) => (
            <ItineraryTimelineStop
              key={stop.place_id || index}
              stop={stop}
              isLast={index === stops.length - 1}
              onOpenPlace={handlePlacePress}
              onRemove={handleRemoveStop}
            />
          ))
        )}

        <View className={stops.length === 0 ? 'mt-sm' : 'ml-16 mt-sm'}>
          <AppButton
            variant="secondary"
            size="sm"
            leftIcon={<AppIcon Icon={IconPlus} size="sm" color="accent" />}
            onPress={handleAddStop}
          >
            Add a stop
          </AppButton>
        </View>
      </ScrollView>

      <View
        className="absolute left-0 right-0 border-t border-surface-raised bg-surface p-md pb-md"
        style={{ bottom: tabBarHeight }}
      >
        <AppButton
          leftIcon={<AppIcon Icon={IconNavigation} size="sm" color="inverse" />}
          onPress={handleStartNavigation}
          variant="primary"
          size="lg"
          fullWidth
          disabled={stops.length === 0}
        >
          Start Exploring
        </AppButton>
      </View>
    </AppScreen>
  );
}
