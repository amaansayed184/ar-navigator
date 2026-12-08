import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { SavedPlaceCard } from '@/components/composed/SavedPlaceCard';
import { StaggeredListItem } from '@/components/composed/StaggeredListItem';
import { PlaceCardSkeleton } from '@/components/composed/PlaceCardSkeleton';
import { AppText } from '@/components/primitives/AppText';
import { AppButton } from '@/components/primitives/AppButton';
import { ErrorState } from '@/components/primitives/ErrorState';
import { EmptyState } from '@/components/primitives/EmptyState';
import { Colors } from '@/constants/colors';
import { useAppTheme } from '@/context/ThemeContext';
import { useSavedPlaces, useUnsavePlace } from '@/hooks/useSavedPlaces';
import type { Place } from '@/types/api';

const PAGE_LIMIT = 20;

export default function SavedScreen() {
  const insets = useSafeAreaInsets();
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];
  const router = useRouter();

  // ── Select mode ─────────────────────────────────────────────────
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const { mutateAsync: unsavePlaceAsync } = useUnsavePlace();
  const [isRemoving, setIsRemoving] = useState(false);

  // ── Pagination ───────────────────────────────────────────────────
  const [page, setPage] = useState(1);
  const [accumulatedPlaces, setAccumulatedPlaces] = useState<Place[]>([]);

  // ── Data Fetching ────────────────────────────────────────────────
  const {
    data: savedRes,
    isPending,
    isFetching,
    isError,
    refetch,
  } = useSavedPlaces({
    page,
    limit: PAGE_LIMIT,
  });

  const hasMore: boolean = ((savedRes as any)?.data ?? []).length === PAGE_LIMIT;

  // Resetting to page 1 already triggers a refetch via the query key change;
  // only need an explicit refetch() when we're already on page 1.
  const handleRefresh = useCallback(() => {
    if (page !== 1) {
      setPage(1);
    } else {
      refetch();
    }
  }, [page, refetch]);

  // Append new page results into accumulated list
  useEffect(() => {
    const incoming: Place[] = (savedRes as any)?.data ?? [];
    if (page === 1) {
      setAccumulatedPlaces(incoming);
    } else if (incoming.length > 0) {
      setAccumulatedPlaces((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        return [...prev, ...incoming.filter((p) => !existingIds.has(p.id))];
      });
    }
  }, [savedRes, page]);

  // ── Select mode handlers ─────────────────────────────────────────
  const exitSelectMode = useCallback(() => {
    setSelectMode(false);
    setSelectedIds([]);
  }, []);

  const toggleSelectMode = useCallback(() => {
    if (selectMode) {
      exitSelectMode();
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setSelectMode(true);
    }
  }, [selectMode, exitSelectMode]);

  const toggleSelected = useCallback((id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const allSelected = selectedIds.length > 0 && selectedIds.length === accumulatedPlaces.length;
  const toggleSelectAll = useCallback(() => {
    setSelectedIds(allSelected ? [] : accumulatedPlaces.map((p) => p.id));
  }, [allSelected, accumulatedPlaces]);

  const handleRemoveSelected = useCallback(async () => {
    if (selectedIds.length === 0) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    setIsRemoving(true);
    try {
      await Promise.all(selectedIds.map((id) => unsavePlaceAsync(id)));
      setAccumulatedPlaces((prev) => prev.filter((p) => !selectedIds.includes(p.id)));
    } finally {
      setIsRemoving(false);
      exitSelectMode();
    }
  }, [selectedIds, unsavePlaceAsync, exitSelectMode]);

  const handleAddToItinerary = useCallback(() => {
    if (selectedIds.length === 0) return;
    router.push({
      pathname: '/(tabs)/itinerary/plan',
      params: { placeIds: selectedIds.join(',') },
    });
    exitSelectMode();
  }, [selectedIds, router, exitSelectMode]);

  // ── Render helpers ────────────────────────────────────────────────

  const renderItem = useCallback(
    ({ item, index }: { item: Place; index: number }) => (
      <StaggeredListItem index={index}>
        <SavedPlaceCard
          place={item}
          selectMode={selectMode}
          selected={selectedIds.includes(item.id)}
          onPress={() => router.push(`/place/${item.id}`)}
          onToggleSelect={() => toggleSelected(item.id)}
        />
      </StaggeredListItem>
    ),
    [router, selectMode, selectedIds, toggleSelected],
  );

  const ListFooter = useMemo(() => {
    if (!accumulatedPlaces.length) return null;
    if (isFetching && page > 1) {
      return (
        <View className="items-center py-4">
          <ActivityIndicator color={palette.primary} />
        </View>
      );
    }
    if (hasMore && !selectMode) {
      return (
        <View className="items-center py-4">
          <AppButton variant="ghost" size="sm" onPress={() => setPage((p) => p + 1)}>
            Load more
          </AppButton>
        </View>
      );
    }
    return null;
  }, [accumulatedPlaces.length, isFetching, page, hasMore, selectMode, palette.primary]);

  const ListEmpty = useMemo(() => {
    if (isPending || isFetching) return null;
    return (
      <EmptyState
        title="No saved places yet"
        message="Keep track of your favorite spots by saving them here."
        action={{
          label: 'Start exploring',
          onPress: () => router.push('/(tabs)/search'),
        }}
      />
    );
  }, [isPending, isFetching, router]);

  return (
    <View style={{ flex: 1, backgroundColor: palette.background }}>
      {/* ── Header ────────────────────────────────────────────── */}
      <View
        style={{ paddingTop: insets.top + 16, paddingBottom: 16 }}
        className="flex-row items-center justify-between border-b border-surface-subtle bg-background px-4"
      >
        <AppText variant="title-lg">Saved Places</AppText>
        {accumulatedPlaces.length > 0 && (
          <AppButton variant="ghost" size="sm" onPress={toggleSelectMode}>
            {selectMode ? 'Cancel' : 'Select'}
          </AppButton>
        )}
      </View>

      {/* ── Selection summary row ────────────────────────────────── */}
      {selectMode && (
        <View className="flex-row items-center justify-between px-4 py-3">
          <AppText variant="label-md" color="muted">
            {selectedIds.length} selected
          </AppText>
          <AppButton variant="ghost" size="sm" onPress={toggleSelectAll}>
            {allSelected ? 'Deselect all' : 'Select all'}
          </AppButton>
        </View>
      )}

      {/* ── Results ─────────────────────────────────────────────── */}
      {isError ? (
        <ErrorState
          message="Couldn't load your saved places. Check your connection and try again."
          onRetry={() => refetch()}
          fullScreen
        />
      ) : isPending && page === 1 ? (
        <View className="flex-row flex-wrap px-2 pt-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <View key={i} style={{ width: '50%', paddingHorizontal: 8 }}>
              <PlaceCardSkeleton variant="grid" />
            </View>
          ))}
        </View>
      ) : (
        <FlashList
          data={accumulatedPlaces}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          numColumns={2}
          contentContainerStyle={{
            paddingBottom: insets.bottom + (selectMode ? 96 : 80),
            paddingTop: 8,
            paddingHorizontal: 8,
          }}
          refreshing={isFetching && page === 1}
          onRefresh={handleRefresh}
          ListEmptyComponent={ListEmpty}
          ListFooterComponent={ListFooter}
        />
      )}

      {/* ── Sticky Bulk Action Bar ───────────────────────────────── */}
      {selectMode && (
        <View
          className="absolute bottom-0 left-0 right-0 flex-row gap-3 border-t border-surface-subtle bg-surface px-4 pt-3 shadow-lg"
          style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        >
          <View style={{ flex: 1 }}>
            <AppButton
              variant="secondary"
              disabled={selectedIds.length === 0}
              loading={isRemoving}
              onPress={handleRemoveSelected}
              fullWidth
            >
              Remove selected
            </AppButton>
          </View>
          <View style={{ flex: 1 }}>
            <AppButton
              variant="primary"
              disabled={selectedIds.length === 0}
              onPress={handleAddToItinerary}
              fullWidth
            >
              Add to itinerary
            </AppButton>
          </View>
        </View>
      )}
    </View>
  );
}
