import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';

import { DestinationRow } from '@/components/composed/DestinationRow';
import { LocationStatus } from '@/components/composed/LocationStatus';
import { SearchBar } from '@/components/composed/SearchBar';
import { AppScreen } from '@/components/primitives/AppScreen';
import { AppText } from '@/components/primitives/AppText';
import { EmptyState } from '@/components/primitives/EmptyState';
import { Colors } from '@/constants/colors';
import { SAMPLE_PLACES } from '@/constants/samplePlaces';
import { useAppTheme } from '@/context/ThemeContext';
import { distanceMeters } from '@/core/route/geo';
import { useLocation } from '@/hooks/useLocation';
import { usePlaceSearch } from '@/hooks/usePlaces';
import { useNavStore } from '@/store/navStore';
import type { Place } from '@/types/navigation';

export default function ExploreScreen() {
  const router = useRouter();
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];
  const { fix, permission, error, retry } = useLocation();
  const setDestination = useNavStore((s) => s.setDestination);
  const [query, setQuery] = useState('');
  const searching = query.trim().length >= 3;
  const search = usePlaceSearch(query, fix);

  const distanceTo = (p: Place) =>
    fix
      ? distanceMeters({ lat: fix.lat, lng: fix.lng }, { lat: p.latitude, lng: p.longitude })
      : null;

  const places = useMemo(() => {
    const list = searching ? (search.data ?? []) : SAMPLE_PLACES;
    if (searching || !fix) return list;
    return [...list].sort((a, b) => (distanceTo(a) ?? 0) - (distanceTo(b) ?? 0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searching, search.data, fix?.lat, fix?.lng]);

  const choose = (place: Place) => {
    setDestination(place);
    router.navigate('/route');
  };

  return (
    <AppScreen padded={false}>
      <FlatList
        data={places}
        keyExtractor={(p) => p.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 140, gap: 10 }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View className="gap-lg pb-sm pt-md">
            <View className="gap-xs">
              <AppText variant="label-sm" color="accent">
                AR NAVIGATOR · WALKING
              </AppText>
              <AppText variant="title-lg">Where to?</AppText>
              <AppText variant="body-sm" color="muted">
                Pick a destination, then follow it in 3D or through your camera.
              </AppText>
            </View>
            <LocationStatus
              permission={permission}
              accuracy={fix?.accuracy ?? null}
              error={error}
              onRetry={retry}
            />
            <SearchBar
              value={query}
              onChangeText={setQuery}
              placeholder="Search a place in Mumbai…"
            />
            <View className="flex-row items-center justify-between pt-xs">
              <AppText variant="title-sm">{searching ? 'Results' : 'Nearby landmarks'}</AppText>
              {searching && search.isFetching && (
                <ActivityIndicator size="small" color={palette.primary} />
              )}
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <DestinationRow
            place={item}
            distanceMeters={distanceTo(item)}
            onPress={() => choose(item)}
          />
        )}
        ListEmptyComponent={
          searching && !search.isFetching ? (
            <EmptyState
              title={search.isError ? 'Search failed' : 'No places found'}
              message={
                search.isError
                  ? (search.error as Error).message
                  : 'Try a different name or spelling.'
              }
            />
          ) : null
        }
      />
    </AppScreen>
  );
}
