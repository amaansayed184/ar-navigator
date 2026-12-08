import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity, RefreshControl } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MapView, { Marker, PROVIDER_GOOGLE, type Region } from 'react-native-maps';
import BottomSheet, { BottomSheetFlatList } from '@gorhom/bottom-sheet';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import {
  IconAdjustmentsHorizontal,
  IconCurrentLocation,
  IconMapPin,
  IconUser,
} from '@tabler/icons-react-native';

import { AppText } from '@/components/primitives/AppText';
import { AppIcon } from '@/components/primitives/AppIcon';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ErrorState } from '@/components/primitives/ErrorState';
import { LoadingState } from '@/components/primitives/LoadingState';
import { RecoCard } from '@/components/composed/RecoCard';
import { PlaceCard } from '@/components/composed/PlaceCard';
import { StaggeredListItem } from '@/components/composed/StaggeredListItem';
import { FiltersSheet, FiltersSheetRef } from '@/components/composed/FiltersSheet';
import { FilterChipGroup } from '@/components/composed/FilterChipGroup';

import { usePersonalized, useHiddenGems } from '@/hooks/useRecommendations';
import { useFoodPlaces } from '@/hooks/useFoodPlaces';
import { FOOD_CATEGORY_NAMES } from '@/utils/foodRank';
import { useCategories, useThemes } from '@/hooks/useMeta';
import { useAppTheme } from '@/context/ThemeContext';
import { Colors } from '@/constants/colors';
import { getMapStyle } from '@/utils/mapStyle';
import { useMapStore } from '@/store/mapStore';
import { Place } from '@/types/api';

const INITIAL_DELTA = 0.05;
const REGION_DEBOUNCE_MS = 400;
// Where the dataset's places are (Vile Parle, Juhu, Andheri West). If the device is far from
// there, the map starts on the places instead of on an empty viewport around the user.
const DATA_CENTER = { lat: 19.09, lng: 72.85 };
const DATA_DELTA = 0.09;
// Fixed carousel-card width for the horizontal "Best right now"/"Hidden gems"
// sections — PlaceCard/RecoCard are naturally full-width, so a horizontal
// ScrollView needs to constrain each item itself.
const CAROUSEL_CARD_WIDTH = 280;

export default function ExploreScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];

  const mapRef = useRef<MapView>(null);
  const sheetRef = useRef<BottomSheet>(null);
  const filtersRef = useRef<FiltersSheetRef>(null);
  const regionDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  const snapPoints = useMemo(() => ['38%', '70%'], []);
  const [sheetIndex, setSheetIndex] = useState(0);

  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [activeCategory, setActiveCategory] = useState<string | null>('All');
  const [farFromPlaces, setFarFromPlaces] = useState(false);
  const autoJumped = useRef(false);

  const bbox = useMapStore((s) => s.bbox);
  const setMapRegion = useMapStore((s) => s.setRegion);

  const openPlace = useCallback(
    (placeId: string) => {
      if (__DEV__) console.info('[PlaceOpen] navigating', placeId);
      router.push({ pathname: '/place/[id]', params: { id: placeId } });
    },
    [router],
  );

  // Request location on mount.
  useEffect(() => {
    async function initLocation() {
      if (process.env.EXPO_PUBLIC_MOCK_LOCATION === 'true') {
        const mockLat = process.env.EXPO_PUBLIC_MOCK_LAT
          ? parseFloat(process.env.EXPO_PUBLIC_MOCK_LAT)
          : 19.1071;
        const mockLng = process.env.EXPO_PUBLIC_MOCK_LNG
          ? parseFloat(process.env.EXPO_PUBLIC_MOCK_LNG)
          : 72.8371;
        // D. J. Sanghvi College by default, or reading from .env
        setLocation({ lat: mockLat, lng: mockLng });
        return;
      }

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        // Fallback to Gateway of India if denied
        setLocation({ lat: 18.922, lng: 72.8347 });
        return;
      }

      try {
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      } catch {
        setLocation({ lat: 18.922, lng: 72.8347 }); // Fallback on error
      }
    }
    initLocation();
  }, []);

  // Seed the map store's bbox as soon as we have a starting location, so the
  // nearby query doesn't have to wait for the map's first onRegionChangeComplete.
  useEffect(() => {
    if (location) {
      setMapRegion({
        latitude: location.lat,
        longitude: location.lng,
        latitudeDelta: INITIAL_DELTA,
        longitudeDelta: INITIAL_DELTA,
      });
    }
  }, [location, setMapRegion]);

  const handleRegionChangeComplete = useCallback(
    (region: Region) => {
      if (regionDebounce.current) clearTimeout(regionDebounce.current);
      regionDebounce.current = setTimeout(() => setMapRegion(region), REGION_DEBOUNCE_MS);
    },
    [setMapRegion],
  );

  // Recenters the map on the device location and refreshes "nearby" for that
  // area immediately — used by both the "Near you" pill and the locate FAB.
  const handleRecenter = useCallback(() => {
    if (!location) return;
    setFarFromPlaces(false);
    const region = {
      latitude: location.lat,
      longitude: location.lng,
      latitudeDelta: INITIAL_DELTA,
      longitudeDelta: INITIAL_DELTA,
    };
    mapRef.current?.animateToRegion(region);
    // Update the store right away rather than waiting for the map's debounced
    // onRegionChangeComplete callback, so results refresh without delay.
    if (regionDebounce.current) clearTimeout(regionDebounce.current);
    setMapRegion(region);
  }, [location, setMapRegion]);

  useEffect(() => {
    return () => {
      if (regionDebounce.current) clearTimeout(regionDebounce.current);
    };
  }, []);

  const { data: categoriesRes } = useCategories();
  // This app is about food: the chips and every list below are limited to food categories.
  const categoryList = [
    'All',
    ...(categoriesRes?.data ?? [])
      .map((c: any) => c.name as string)
      .filter((n: string) => (FOOD_CATEGORY_NAMES as readonly string[]).includes(n)),
  ];
  const foodIds = useMemo(
    () =>
      new Set<string>(
        (categoriesRes?.data ?? [])
          .filter((c: any) => (FOOD_CATEGORY_NAMES as readonly string[]).includes(c.name))
          .map((c: any) => c.id as string),
      ),
    [categoriesRes],
  );

  // Recommendation responses only embed {id, slug, strength} per matched theme
  // (not a full Theme record) — look the rest up from the cached theme list.
  const { data: themesRes } = useThemes();
  const themesById = useMemo(
    () => new Map((themesRes?.data ?? []).map((t: any) => [t.id, t])),
    [themesRes],
  );

  // Resolve category ID for filtering
  const categoryId = React.useMemo(() => {
    if (activeCategory === 'All' || !activeCategory) return null;
    const cat = categoriesRes?.data?.find((c: any) => c.name === activeCategory);
    return cat?.id || null;
  }, [activeCategory, categoriesRes]);

  const { data: personalizedRes } = usePersonalized(
    {
      limit: 30,
      category_id: categoryId || undefined,
      lat: location?.lat,
      lng: location?.lng,
      radius_m: 5000,
    },
    !!location,
  );
  const { data: hiddenGemsRes } = useHiddenGems(
    {
      limit: 30,
      category_id: categoryId || undefined,
      lat: location?.lat,
      lng: location?.lng,
      radius_m: 5000,
    },
    !!location,
  );
  // Viewport-driven ("search this area") once the map has reported a region;
  // falls back to a plain radius search around the device location for the
  // brief moment before that first region is available.
  // One request per food category (best-reviewed first), merged — see useFoodPlaces.
  const food = useFoodPlaces(
    bbox
      ? {
          bbox_west: bbox.west,
          bbox_south: bbox.south,
          bbox_east: bbox.east,
          bbox_north: bbox.north,
        }
      : {
          lat: location?.lat ?? 19.1071,
          lng: location?.lng ?? 72.8371,
          radius_m: 5000,
        },
    {
      only: activeCategory && activeCategory !== 'All' ? activeCategory : null,
      from: location,
      enabled: !!location,
    },
  );
  const refetchNearby = food.refetch;
  const isFetchingNearby = food.isFetching;

  // Fallbacks for data paths
  const isFood = (item: any) => foodIds.has((item.place || item).category_id);
  const personalized: any[] = ((personalizedRes as any)?.data || []).filter(isFood).slice(0, 8);
  const hiddenGems: any[] = ((hiddenGemsRes as any)?.data || []).filter(isFood).slice(0, 8);
  const nearby: Place[] = food.places;

  // The first result for the user's own area came back empty and they are far from the places:
  // jump once to where the places are, so the map isn't blank ("Near you" brings them back).
  useEffect(() => {
    if (autoJumped.current || !location || !food.loaded || nearby.length > 0) return;
    const dLat = location.lat - DATA_CENTER.lat;
    const dLng = (location.lng - DATA_CENTER.lng) * Math.cos((location.lat * Math.PI) / 180);
    if (Math.hypot(dLat, dLng) < 0.1) return; // within ~11 km: genuinely nothing nearby
    autoJumped.current = true;
    const region = {
      latitude: DATA_CENTER.lat,
      longitude: DATA_CENTER.lng,
      latitudeDelta: DATA_DELTA,
      longitudeDelta: DATA_DELTA,
    };
    mapRef.current?.animateToRegion(region);
    setMapRegion(region);
    // reacting to a fetched result is what this effect is for; the notice can't be derived
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFarFromPlaces(true);
  }, [location, food.loaded, nearby.length, setMapRegion]);

  // Memoized so unrelated re-renders (sheet snap changes, filter taps, etc.)
  // reuse the same Marker elements instead of recreating them — that
  // recreation, not the platform's default view-tracking, was the actual
  // cause of the lag/flicker (tracksViewChanges={false} "fixes" the flicker
  // but risks a marker's first snapshot landing blank, making it invisible).
  const nearbyMarkers = useMemo(
    () =>
      nearby.map((place) => (
        <Marker
          key={`nearby-${place.id}`}
          coordinate={{ latitude: place.latitude, longitude: place.longitude }}
          onPress={() => openPlace(place.id)}
          anchor={{ x: 0.5, y: 1 }}
        >
          <View className="items-center justify-center">
            <View className="elevation-sm h-8 w-8 items-center justify-center rounded-full border-2 border-surface bg-primary shadow-sm">
              <IconMapPin color={palette.background} size={16} />
            </View>
            <View
              className="mt-0.5 h-2 w-2 rounded-full bg-primary"
              style={{ transform: [{ scaleY: 0.5 }] }}
            />
          </View>
        </Marker>
      )),
    [nearby, openPlace, palette.background],
  );

  return (
    <View className="flex-1 bg-background">
      {/* Map Underlay */}
      {location && (
        <MapView
          ref={mapRef}
          provider={PROVIDER_GOOGLE}
          style={StyleSheet.absoluteFill}
          initialRegion={{
            latitude: location.lat,
            longitude: location.lng,
            latitudeDelta: INITIAL_DELTA,
            longitudeDelta: INITIAL_DELTA,
          }}
          customMapStyle={getMapStyle(colorScheme ?? 'dark')}
          showsUserLocation
          showsMyLocationButton={false}
          scrollEnabled
          zoomEnabled
          pitchEnabled
          rotateEnabled
          onRegionChangeComplete={handleRegionChangeComplete}
        >
          {nearbyMarkers}
        </MapView>
      )}

      {/* Floating header: "Near you" pill + avatar (→ Profile) */}
      <View
        className="absolute left-4 right-4 z-10 flex-row items-center justify-between"
        style={{ top: insets.top + 8 }}
      >
        <TouchableOpacity
          onPress={handleRecenter}
          className="elevation-md rounded-full bg-surface px-4 py-1.5 shadow-md"
          activeOpacity={0.8}
        >
          <AppText variant="label-md">Near you</AppText>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => router.push('/profile')}
          className="elevation-md h-9 w-9 items-center justify-center rounded-full bg-surface shadow-md"
          activeOpacity={0.8}
        >
          <AppIcon Icon={IconUser} size="sm" color="muted" />
        </TouchableOpacity>
      </View>

      {/* Floating search bar — navigates to the Search screen, not an editable input here */}
      <TouchableOpacity
        className="elevation-md absolute left-4 right-4 z-10 rounded-md bg-surface px-4 py-3 shadow-md"
        style={{ top: insets.top + 56 }}
        onPress={() => router.push('/search')}
        activeOpacity={0.8}
      >
        <AppText variant="body-md" color="muted">
          Search places
        </AppText>
      </TouchableOpacity>

      {farFromPlaces && (
        <View
          className="elevation-md absolute left-4 right-4 z-10 rounded-md bg-surface px-4 py-2 shadow-md"
          style={{ top: insets.top + 152 }}
        >
          <AppText variant="body-sm" color="muted">
            No places near you yet. Showing Vile Parle and Juhu, about 40 km away. Tap &ldquo;Near
            you&rdquo; to go back.
          </AppText>
        </View>
      )}

      {/* Category chips overlay */}
      <View
        className="absolute z-10 w-full"
        style={{ top: insets.top + 108 }}
        pointerEvents="box-none"
      >
        <FilterChipGroup
          options={categoryList}
          selected={activeCategory ?? 'All'}
          onSelect={(cat) => setActiveCategory(cat)}
        />
      </View>

      {/* Recenter FAB — floats just above the bottom sheet's current snap
          point; both offsets are percentages (not a mix of px/%) so it tracks
          the sheet consistently across screen sizes. */}
      {location && (
        <View
          className="absolute right-4 z-10"
          style={{ bottom: sheetIndex === 1 ? '72%' : '40%' }}
        >
          <TouchableOpacity
            className="elevation-md h-12 w-12 items-center justify-center rounded-full bg-surface shadow-lg"
            onPress={handleRecenter}
            activeOpacity={0.8}
          >
            <AppIcon Icon={IconCurrentLocation} color="accent" size="md" />
          </TouchableOpacity>
        </View>
      )}

      {/* Bottom Sheet */}
      <BottomSheet
        ref={sheetRef}
        index={0}
        snapPoints={snapPoints}
        enableDynamicSizing={false}
        enableContentPanningGesture={false}
        onChange={setSheetIndex}
        backgroundStyle={{ backgroundColor: palette.surface }}
        handleIndicatorStyle={{ backgroundColor: palette.onSurfaceMuted }}
      >
        <View className="flex-row items-center justify-between px-4 pb-2 pt-1">
          <AppText variant="label-sm" color="muted">
            {nearby.length} food places in view
          </AppText>
          <TouchableOpacity onPress={() => filtersRef.current?.present()} className="p-2">
            <AppIcon Icon={IconAdjustmentsHorizontal} color="muted" size="md" />
          </TouchableOpacity>
        </View>

        <BottomSheetFlatList
          data={nearby}
          keyExtractor={(place: Place) => place.id}
          renderItem={({ item }: { item: Place }) => (
            <View className="px-4 pb-3">
              <PlaceCard place={item} onPress={() => openPlace(item.id)} />
            </View>
          )}
          initialNumToRender={6}
          maxToRenderPerBatch={6}
          windowSize={5}
          contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isFetchingNearby}
              onRefresh={async () => {
                await refetchNearby();
              }}
              tintColor={palette.primary}
              colors={[palette.primary]}
            />
          }
          ListHeaderComponent={
            <View style={{ gap: 24, paddingBottom: 24 }}>
              {/* Best right now */}
              {personalized.length > 0 && (
                <View className="gap-3">
                  <View className="px-4">
                    <AppText variant="title-sm">Best right now</AppText>
                  </View>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }}
                  >
                    {personalized.map((item: any, idx: number) => {
                      const place = item.place || item;
                      // RecommendationResponse.place.themes is {id, slug, strength}[]
                      // (no name/icon) — look the full Theme record up by id.
                      const matchedThemes = (place.themes ?? [])
                        .map((t: any) => {
                          const theme = themesById.get(t.id);
                          return theme ? { theme, score: t.strength } : null;
                        })
                        .filter(Boolean) as { theme: any; score: number }[];
                      return (
                        <StaggeredListItem key={`best-${place.id || idx}`} index={idx}>
                          <View style={{ width: CAROUSEL_CARD_WIDTH }}>
                            <RecoCard
                              inBottomSheet
                              place={place}
                              // RecommendationResponse.score is a 0–10 weighted score, not
                              // the 0–1 fraction RecoCard's "N% Match" display expects.
                              matchScore={typeof item.score === 'number' ? item.score / 10 : 0.5}
                              onPress={() => openPlace(place.id)}
                              matchingThemes={matchedThemes}
                            />
                          </View>
                        </StaggeredListItem>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              {/* Hidden gems */}
              {hiddenGems.length > 0 && (
                <View className="gap-3">
                  <View className="px-4">
                    <AppText variant="title-sm">Hidden gems</AppText>
                  </View>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }}
                  >
                    {hiddenGems.map((item: any, idx: number) => {
                      const place = item.place || item;
                      return (
                        <StaggeredListItem key={`gem-${place.id || idx}`} index={idx}>
                          <View style={{ width: CAROUSEL_CARD_WIDTH }}>
                            <PlaceCard
                              place={place}
                              variant="featured"
                              onPress={() => openPlace(place.id)}
                            />
                          </View>
                        </StaggeredListItem>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              {nearby.length > 0 && (
                <View className="px-4">
                  <AppText variant="title-sm">Food places in this area</AppText>
                </View>
              )}
            </View>
          }
          ListEmptyComponent={
            <>
              {food.isPending && !nearby.length && (
                <LoadingState label="Finding nearby food places..." />
              )}
              {food.isError && !nearby.length && (
                <ErrorState
                  title="Could not load places"
                  message="The places service could not be reached. Check your connection and try again."
                  onRetry={() => {
                    void refetchNearby();
                  }}
                />
              )}
              {food.loaded && !nearby.length && !personalized.length && !hiddenGems.length && (
                <EmptyState
                  icon={IconMapPin}
                  title="No places found"
                  message={`We couldn't find any ${activeCategory !== 'All' ? activeCategory : ''} places in this area.`}
                />
              )}
            </>
          }
        />
      </BottomSheet>

      <FiltersSheet ref={filtersRef} onApply={() => {}} />
    </View>
  );
}
