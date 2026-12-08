import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';

import { DestinationRow } from '@/components/composed/DestinationRow';
import { FilterChipGroup } from '@/components/composed/FilterChipGroup';
import { LocationStatus } from '@/components/composed/LocationStatus';
import { SearchBar } from '@/components/composed/SearchBar';
import { AppScreen } from '@/components/primitives/AppScreen';
import { AppText } from '@/components/primitives/AppText';
import { EmptyState } from '@/components/primitives/EmptyState';
import { Colors } from '@/constants/colors';
import { useAppTheme } from '@/context/ThemeContext';
import { distanceMeters } from '@/core/route/geo';
import { useFoodPlaces } from '@/hooks/useFoodPlaces';
import { useLocation } from '@/hooks/useLocation';
import { useCategories } from '@/hooks/useMeta';
import { usePlaces } from '@/hooks/usePlaces';
import { useSavedPlaces } from '@/hooks/useSavedPlaces';
import { useNavStore } from '@/store/navStore';
import type { Place as NavPlace } from '@/types/navigation';
import type { Place } from '@/types/place';
import { FOOD_CATEGORY_NAMES, rankFood } from '@/utils/foodRank';
import { toNavPlace } from '@/utils/navPlace';

/** South Mumbai — used until the phone has a GPS fix (same fallback as the Explore tab). */
const FALLBACK = { lat: 18.922, lng: 72.8347 };
const ALL = 'All food';

type Row =
  { type: 'header'; key: string; title: string } | { type: 'place'; key: string; place: NavPlace };

/** `res.data` of the places endpoints is the array of places. */
const rawPlaces = (res: unknown): Place[] =>
  ((res as { data?: Place[] } | undefined)?.data ?? []) as Place[];

/**
 * Navigate tab: pick where to eat (good food places near you, best first), then follow it in 3D or
 * through the camera. Tapping "Navigate" on a place screen lands here too.
 */
export default function NavigateTabScreen() {
  const router = useRouter();
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];
  const { fix, permission, error, retry } = useLocation();
  const setDestination = useNavStore((s) => s.setDestination);
  const current = useNavStore((s) => s.destination);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<string>(ALL);
  const q = query.trim();
  const searching = q.length >= 2;

  const center = fix ? { lat: fix.lat, lng: fix.lng } : FALLBACK;
  const { data: categoriesRes } = useCategories();
  const foodIds = useMemo(() => {
    const cats = (categoriesRes?.data ?? []) as { id: string; name: string }[];
    return new Map(
      cats
        .filter((c) => (FOOD_CATEGORY_NAMES as readonly string[]).includes(c.name))
        .map((c) => [c.id, c.name]),
    );
  }, [categoriesRes]);

  // 50 km is the backend's maximum radius: the places all sit in Vile Parle-Juhu-Andheri, so
  // from elsewhere a small radius would show nothing. Ranking puts walkable places first.
  const food = useFoodPlaces(
    { lat: center.lat, lng: center.lng, radius_m: 50000 },
    { only: kind === ALL ? null : kind, from: center },
  );
  const search = usePlaces({ q, limit: 40 });
  const saved = useSavedPlaces({ limit: 20 });

  const distanceTo = (p: NavPlace) =>
    fix
      ? distanceMeters({ lat: fix.lat, lng: fix.lng }, { lat: p.latitude, lng: p.longitude })
      : null;

  const rows = useMemo<Row[]>(() => {
    if (searching) {
      // search shows food places only, best first (other categories are not what this tab is for)
      const found = rawPlaces(search.data)
        .filter((p) => !!p.category_id && foodIds.has(p.category_id))
        .map((p) => ({ ...p, category_name: foodIds.get(p.category_id!)! }));
      return rankFood(found, center).map((p) => ({
        type: 'place',
        key: `s-${p.id}`,
        place: toNavPlace(p),
      }));
    }
    const out: Row[] = [];
    const savedPlaces = rawPlaces(saved.data).map((p) =>
      toNavPlace({ ...p, category_name: p.category_id ? foodIds.get(p.category_id) : null }),
    );
    if (savedPlaces.length) {
      out.push({ type: 'header', key: 'h-saved', title: 'Your saved places' });
      savedPlaces.forEach((place) => out.push({ type: 'place', key: `v-${place.id}`, place }));
    }
    out.push({
      type: 'header',
      key: 'h-food',
      title: fix ? 'Top food places near you' : 'Top food places in Mumbai',
    });
    food.places
      .filter((p) => !savedPlaces.some((s) => s.id === p.id))
      .forEach((p) => out.push({ type: 'place', key: `f-${p.id}`, place: toNavPlace(p) }));
    return out;
    // `center` is derived from fix
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searching, search.data, saved.data, food.places, foodIds, fix?.lat, fix?.lng]);

  const loading = searching ? search.isFetching : food.isPending;
  const failed = searching ? search.isError : food.isError;
  const failure = (searching ? search.error : food.error) as Error | null;

  const choose = (place: NavPlace) => {
    setDestination(place);
    router.push('/nav/route');
  };

  return (
    <AppScreen padded={false}>
      <FlatList
        data={rows}
        keyExtractor={(r) => r.key}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 140, gap: 10 }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View className="gap-lg pb-sm pt-md">
            <View className="gap-xs">
              <AppText variant="label-sm" color="accent">
                WALKING NAVIGATION
              </AppText>
              <AppText variant="title-lg">Where to eat?</AppText>
              <AppText variant="body-sm" color="muted">
                Well-reviewed restaurants, cafes and bakeries, nearest good ones first. Pick one,
                then follow it in 3D or through your camera.
              </AppText>
            </View>
            {current && (
              <View className="gap-xs">
                <AppText variant="title-sm">Current destination</AppText>
                <DestinationRow
                  place={current}
                  distanceMeters={distanceTo(current)}
                  onPress={() => router.push('/nav/route')}
                />
              </View>
            )}
            <LocationStatus
              permission={permission}
              accuracy={fix?.accuracy ?? null}
              error={error}
              onRetry={retry}
            />
            <SearchBar
              value={query}
              onChangeText={setQuery}
              placeholder="Search restaurants, cafes…"
            />
            {!searching && (
              <FilterChipGroup
                options={[ALL, ...FOOD_CATEGORY_NAMES]}
                selected={kind}
                onSelect={(k) => setKind(k ?? ALL)}
              />
            )}
            {loading && <ActivityIndicator size="small" color={palette.primary} />}
          </View>
        }
        renderItem={({ item }) =>
          item.type === 'header' ? (
            <View className="pt-xs">
              <AppText variant="title-sm">{item.title}</AppText>
            </View>
          ) : (
            <DestinationRow
              place={item.place}
              distanceMeters={distanceTo(item.place)}
              onPress={() => choose(item.place)}
            />
          )
        }
        ListEmptyComponent={
          loading ? undefined : (
            <EmptyState
              title={
                failed
                  ? 'Could not load places'
                  : searching
                    ? 'No food places found'
                    : 'No food places yet'
              }
              message={
                failed
                  ? (failure?.message ?? 'Check that the backend is reachable.')
                  : searching
                    ? 'Try a different name or spelling.'
                    : 'Good places to eat will appear here.'
              }
            />
          )
        }
      />
    </AppScreen>
  );
}
