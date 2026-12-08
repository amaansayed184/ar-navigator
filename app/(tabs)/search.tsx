import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { useRouter, useLocalSearchParams, type Href } from 'expo-router';
import { IconArrowLeft, IconSearch } from '@tabler/icons-react-native';

import { SearchBar } from '@/components/composed/SearchBar';
import { FilterChipGroup } from '@/components/composed/FilterChipGroup';
import { PlaceCard } from '@/components/composed/PlaceCard';
import { StaggeredListItem } from '@/components/composed/StaggeredListItem';
import { PlaceCardSkeleton } from '@/components/composed/PlaceCardSkeleton';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ErrorState } from '@/components/primitives/ErrorState';
import { AppButton } from '@/components/primitives/AppButton';
import { AppIcon } from '@/components/primitives/AppIcon';
import { AppText } from '@/components/primitives/AppText';
import { Colors } from '@/constants/colors';
import { useAppTheme } from '@/context/ThemeContext';
import { useCategories, useAreas } from '@/hooks/useMeta';
import { FOOD_CATEGORY_NAMES } from '@/utils/foodRank';
import { useHideTabBar } from '@/hooks/useHideTabBar';
import { usePlaces } from '@/hooks/usePlaces';
import { usePlacePickerStore } from '@/store/placePickerStore';
import type { Category, Area, Place } from '@/types/api';

const DEBOUNCE_MS = 300;
const PAGE_LIMIT = 20;

export default function SearchScreen() {
  useHideTabBar();
  const insets = useSafeAreaInsets();
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];
  const router = useRouter();

  // Reached either from Explore's search bar (normal search → Place Detail),
  // or pushed with ?selectMode=true by a flow that needs to pick a place
  // (e.g. adding a stop to an itinerary) — in which case tapping a result
  // hands it back via placePickerStore instead of navigating to Place Detail.
  //
  // `returnTo` names the exact caller route (e.g. /(tabs)/itinerary/[id])
  // and is used with router.dismissTo() instead of router.back(): this
  // screen is a top-level Tabs.Screen (href: null), so when it's reached by
  // pushing across from a route nested several levels deep inside another
  // tab's own Stack (like itinerary/[id]), a plain back() can pop past that
  // nested Stack instead of landing back on it — dismissTo() targets the
  // route explicitly and doesn't have that ambiguity.
  const { selectMode, returnTo } = useLocalSearchParams<{
    selectMode?: string;
    returnTo?: string;
  }>();
  const isSelectMode = selectMode === 'true';
  const pickPlace = usePlacePickerStore((s) => s.pickPlace);

  // ── Input & debounced query ──────────────────────────────────────
  const [inputValue, setInputValue] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(inputValue.trim());
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [inputValue]);

  const handleClear = useCallback(() => {
    setInputValue('');
    setQuery('');
    setPage(1);
    setAccumulatedPlaces([]);
  }, []);

  // ── Filter selections ────────────────────────────────────────────
  const [selectedCategoryName, setSelectedCategoryName] = useState<string | null>(null);
  const [selectedAreaName, setSelectedAreaName] = useState<string | null>(null);

  const handleSearchTextChange = useCallback((text: string) => {
    setInputValue(text);
    if (text.length > 0) {
      setSelectedCategoryName(null);
      setSelectedAreaName(null);
    }
  }, []);

  const handleCategorySelect = useCallback((name: string | null) => {
    setSelectedCategoryName(name);
    if (name) {
      setInputValue('');
      setQuery('');
    }
  }, []);

  const handleAreaSelect = useCallback((name: string | null) => {
    setSelectedAreaName(name);
    if (name) {
      setInputValue('');
      setQuery('');
    }
  }, []);

  // ── Pagination ───────────────────────────────────────────────────
  const [page, setPage] = useState(1);
  const [accumulatedPlaces, setAccumulatedPlaces] = useState<Place[]>([]);

  // Reset pagination whenever filters change
  useEffect(() => {
    setPage(1);
    setAccumulatedPlaces([]);
  }, [query, selectedCategoryName, selectedAreaName]);

  // ── Meta data ────────────────────────────────────────────────────
  const { data: categoriesRes } = useCategories();
  const { data: areasRes } = useAreas();

  const categories = useMemo<Category[]>(() => (categoriesRes as any)?.data ?? [], [categoriesRes]);
  const areas = useMemo<Area[]>(() => (areasRes as any)?.data ?? [], [areasRes]);

  // This app is about food: outside the itinerary "pick a place" mode, the category chips and
  // the results are limited to food categories.
  const foodOnly = !isSelectMode;
  const visibleCategories = useMemo(
    () =>
      foodOnly
        ? categories.filter((c) => (FOOD_CATEGORY_NAMES as readonly string[]).includes(c.name))
        : categories,
    [categories, foodOnly],
  );
  const categoryNames = useMemo(() => visibleCategories.map((c) => c.name), [visibleCategories]);
  const areaNames = useMemo(() => areas.map((a) => a.name), [areas]);

  const selectedCategoryId = useMemo(
    () => categories.find((c) => c.name === selectedCategoryName)?.id ?? undefined,
    [categories, selectedCategoryName],
  );

  const selectedAreaId = useMemo(
    () => areas.find((a) => a.name === selectedAreaName)?.id ?? undefined,
    [areas, selectedAreaName],
  );

  // ── Search query ─────────────────────────────────────────────────
  const {
    data: placesRes,
    isPending,
    isFetching,
    isError,
    refetch,
  } = usePlaces({
    q: query || undefined,
    category_id: selectedCategoryId,
    area_id: selectedAreaId,
    page,
    limit: PAGE_LIMIT,
  });

  const places: Place[] = useMemo(() => (placesRes as any)?.data ?? [], [placesRes]);

  const hasMore: boolean = places.length === PAGE_LIMIT;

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
    const incoming: Place[] = (placesRes as any)?.data ?? [];
    if (page === 1) {
      setAccumulatedPlaces(incoming);
    } else if (incoming.length > 0) {
      setAccumulatedPlaces((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        return [...prev, ...incoming.filter((p) => !existingIds.has(p.id))];
      });
    }
  }, [placesRes, page]);

  const hasActiveFilter = !!(query || selectedCategoryId || selectedAreaId);

  // Filtered at display time so the page-size logic above still sees raw pages.
  const shownPlaces = useMemo(() => {
    if (!foodOnly) return accumulatedPlaces;
    const ids = new Set(visibleCategories.map((c) => c.id));
    return accumulatedPlaces.filter((p) => !!p.category_id && ids.has(p.category_id));
  }, [accumulatedPlaces, foodOnly, visibleCategories]);

  const handleSelectPlace = useCallback(
    (place: Place) => {
      if (isSelectMode) {
        pickPlace(place);
        if (returnTo) {
          // `returnTo` is a runtime string carried through a route param, not
          // a value typed-routes can verify statically — the caller always
          // supplies one of its own known-valid route paths.
          router.dismissTo(returnTo as Href);
        } else {
          router.back();
        }
      } else {
        router.push({ pathname: '/place/[id]', params: { id: place.id } });
      }
    },
    [isSelectMode, pickPlace, returnTo, router],
  );

  // ── Render helpers ────────────────────────────────────────────────

  const renderItem = useCallback(
    ({ item, index }: { item: Place; index: number }) => (
      <StaggeredListItem index={index}>
        <View className="px-4 py-1.5">
          <PlaceCard place={item} variant="list" onPress={() => handleSelectPlace(item)} />
        </View>
      </StaggeredListItem>
    ),
    [handleSelectPlace],
  );

  const ListFooter = useMemo(() => {
    if (!hasActiveFilter || !accumulatedPlaces.length) return null;
    if (isFetching && page > 1) {
      return (
        <View className="items-center py-4">
          <ActivityIndicator color={palette.primary} />
        </View>
      );
    }
    if (hasMore) {
      return (
        <View className="items-center py-4">
          <AppButton variant="ghost" size="sm" onPress={() => setPage((p) => p + 1)}>
            Load more
          </AppButton>
        </View>
      );
    }
    return null;
  }, [hasActiveFilter, accumulatedPlaces.length, isFetching, page, hasMore, palette.primary]);

  const ListEmpty = useMemo(() => {
    if (!hasActiveFilter) return null;
    if (isPending || isFetching) return null;
    return <EmptyState title="No places found" message="Try a different search term or filter." />;
  }, [hasActiveFilter, isPending, isFetching]);

  return (
    <View style={{ flex: 1, backgroundColor: palette.background }}>
      {/* ── Search Header ───────────────────────────────────────── */}
      <View
        style={{ paddingTop: insets.top + 8, paddingBottom: 8 }}
        className="border-b border-surface-subtle bg-background"
      >
        <View className="flex-row items-center gap-2 px-4 pb-3">
          <TouchableOpacity
            onPress={() => router.back()}
            className="h-10 w-10 items-center justify-center"
            hitSlop={8}
          >
            <AppIcon Icon={IconArrowLeft} size="md" color="default" />
          </TouchableOpacity>
          <View className="flex-1">
            <SearchBar
              value={inputValue}
              onChangeText={handleSearchTextChange}
              onClear={handleClear}
              placeholder="Search places…"
            />
          </View>
          {isFetching && <ActivityIndicator size="small" color={palette.primary} />}
        </View>

        {isSelectMode && (
          <View className="px-4 pb-2">
            <AppText variant="label-sm" color="muted">
              Pick a place to add to your itinerary
            </AppText>
          </View>
        )}

        {categoryNames.length > 0 && (
          <FilterChipGroup
            options={categoryNames}
            selected={selectedCategoryName}
            onSelect={handleCategorySelect}
          />
        )}

        {areaNames.length > 0 && (
          <View className="mt-2">
            <FilterChipGroup
              options={areaNames}
              selected={selectedAreaName}
              onSelect={handleAreaSelect}
            />
          </View>
        )}
      </View>

      {/* ── Results ─────────────────────────────────────────────── */}
      {isError ? (
        <ErrorState
          message="Couldn't load results. Check your connection and try again."
          onRetry={() => refetch()}
          fullScreen
        />
      ) : !hasActiveFilter ? (
        <View className="flex-1 items-center justify-center gap-3">
          <AppIcon Icon={IconSearch} size="lg" color="muted" />
          <EmptyState
            title="Search or pick a filter"
            message="Type at least 2 characters or select a category or area."
          />
        </View>
      ) : isPending && page === 1 ? (
        <View className="pt-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <View key={i} className="px-4">
              <PlaceCardSkeleton variant="list" />
            </View>
          ))}
        </View>
      ) : (
        <FlashList
          data={shownPlaces}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={{
            paddingBottom: insets.bottom + 80,
            paddingTop: 8,
          }}
          refreshing={isFetching && page === 1}
          onRefresh={handleRefresh}
          ListEmptyComponent={ListEmpty}
          ListFooterComponent={ListFooter}
        />
      )}
    </View>
  );
}
