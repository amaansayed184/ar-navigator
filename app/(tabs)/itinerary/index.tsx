import React from 'react';
import { View, TouchableOpacity, Alert } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import {
  IconMapRoute,
  IconCalendar,
  IconTrash,
  IconWand,
  IconChevronRight,
  IconWalk,
  IconRun,
  IconHourglassLow,
} from '@tabler/icons-react-native';
import * as Haptics from 'expo-haptics';

import { AppScreen } from '@/components/primitives/AppScreen';
import { AppText } from '@/components/primitives/AppText';
import { AppCard } from '@/components/primitives/AppCard';
import { AppIcon } from '@/components/primitives/AppIcon';
import { LoadingState } from '@/components/primitives/LoadingState';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ErrorState } from '@/components/primitives/ErrorState';
import { useItineraries, useDeleteItinerary } from '@/hooks/useItineraries';
import { Itinerary } from '@/types/api';
import dayjs from 'dayjs';

const PACE_META: Record<string, { icon: typeof IconWalk; label: string }> = {
  relaxed: { icon: IconWalk, label: 'Relaxed' },
  medium: { icon: IconHourglassLow, label: 'Medium' },
  fast: { icon: IconRun, label: 'Fast' },
};

const STATUS_LABEL: Record<string, string> = {
  generating: 'Generating…',
  draft: 'Draft',
  active: 'Upcoming',
  completed: 'Completed',
  archived: 'Archived',
};

export default function ItineraryScreen() {
  const router = useRouter();

  const { data: response, isLoading, isError, refetch } = useItineraries();
  const deleteMutation = useDeleteItinerary();

  const itineraries: Itinerary[] = (response?.data as any) ?? [];

  const handlePlanTrip = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push('/(tabs)/itinerary/plan');
  };

  const handleItineraryPress = (id: string) => {
    Haptics.selectionAsync();
    router.push(`/(tabs)/itinerary/${id}`);
  };

  const handleDelete = (id: string, title: string) => {
    Alert.alert('Delete Itinerary', `Are you sure you want to delete "${title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          deleteMutation.mutate(id);
        },
      },
    ]);
  };

  const renderItem = ({ item }: { item: Itinerary }) => {
    const isGenerating = item.status === 'generating';
    const paceMeta = item.pace ? PACE_META[item.pace] : null;

    return (
      <View className="mb-md px-md">
        <AppCard onPress={() => handleItineraryPress(item.id)}>
          <View className="flex-row items-center justify-between p-md">
            <View className="flex-1 pr-md">
              <View className="flex-row items-center gap-sm">
                <AppText variant="title-sm">{item.title}</AppText>
                <View
                  className={`rounded-full px-sm py-0.5 ${isGenerating ? 'bg-accent/15' : 'bg-surface-subtle'}`}
                >
                  <AppText variant="label-sm" color={isGenerating ? 'accent' : 'muted'}>
                    {STATUS_LABEL[item.status] ?? item.status}
                  </AppText>
                </View>
              </View>
              <View className="mt-xs flex-row items-center gap-md">
                <View className="flex-row items-center gap-xs">
                  <AppIcon Icon={IconCalendar} size="sm" color="muted" />
                  <AppText variant="body-sm" color="muted">
                    {item.start_date ? dayjs(item.start_date).format('MMM D') : 'Flexible'}
                  </AppText>
                </View>
                {paceMeta && (
                  <View className="flex-row items-center gap-xs">
                    <AppIcon Icon={paceMeta.icon} size="sm" color="muted" />
                    <AppText variant="body-sm" color="muted">
                      {paceMeta.label}
                    </AppText>
                  </View>
                )}
              </View>
            </View>
            <TouchableOpacity
              onPress={() => handleDelete(item.id, item.title)}
              className="h-10 w-10 items-center justify-center rounded-full bg-surface-subtle"
            >
              <AppIcon Icon={IconTrash} size="sm" color="error" />
            </TouchableOpacity>
          </View>
        </AppCard>
      </View>
    );
  };

  return (
    <AppScreen>
      <Stack.Screen options={{ headerShown: false }} />
      <View className="px-md py-lg">
        <AppText variant="title-lg">Trips</AppText>
      </View>

      <View className="px-md pb-md">
        <AppCard onPress={handlePlanTrip} variant="default">
          <View className="flex-row items-center gap-md p-lg">
            <View className="bg-accent/15 h-14 w-14 items-center justify-center rounded-full">
              <AppIcon Icon={IconWand} size="lg" color="accent" />
            </View>
            <View className="flex-1">
              <AppText variant="title-sm">Plan a trip</AppText>
              <AppText variant="body-sm" color="muted">
                AI drafts an itinerary, you refine it
              </AppText>
            </View>
            <AppIcon Icon={IconChevronRight} size="md" color="muted" />
          </View>
        </AppCard>
      </View>

      <View className="flex-1">
        {isLoading ? (
          <LoadingState label="Loading itineraries..." />
        ) : isError ? (
          <ErrorState message="Failed to load itineraries" onRetry={refetch} />
        ) : itineraries.length === 0 ? (
          <EmptyState
            icon={IconMapRoute}
            title="No trips yet"
            message='Tap "Plan a trip" above to get started.'
          />
        ) : (
          <FlashList
            data={itineraries}
            renderItem={renderItem}
            // @ts-ignore
            estimatedItemSize={120}
            contentContainerStyle={{ paddingBottom: 160 }}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </AppScreen>
  );
}
