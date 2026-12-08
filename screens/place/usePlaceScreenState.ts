import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { usePlaceDetail } from '@/hooks/usePlaceDetails';
import { useSavePlace, useUnsavePlace, useSavedPlaces } from '@/hooks/useSavedPlaces';
import { useLogActivity } from '@/hooks/useActivity';
import { useNavStore } from '@/store/navStore';
import { useSavedStore } from '@/store/savedStore';
import { toNavPlace } from '@/utils/navPlace';
import type { PlaceMedia, Theme as ThemeModel } from '@/types/api';
import { formatVisitDuration } from './utils';

/**
 * Data-fetching, derived values, and handlers for the place detail screen.
 * Kept out of PlaceScreen.tsx so the screen file stays a thin composition layer.
 */
export function usePlaceScreenState(id: string | undefined) {
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [voteTheme, setVoteTheme] = useState<ThemeModel | null>(null);

  // One aggregate call (themes/facilities/media/reviews-preview/theme-votes)
  // instead of five separate ones.
  const { data: detailRes, isPending, isError, error, refetch } = usePlaceDetail(id!);
  const { data: savedRes } = useSavedPlaces();

  const { mutate: savePlace } = useSavePlace();
  const { mutate: unsavePlace } = useUnsavePlace();
  const { mutate: logActivity } = useLogActivity();

  const place = (detailRes as any)?.data;
  const themes: any[] = place?.themes ?? [];
  const facilities: any[] = place?.facilities ?? [];
  const mediaItems: PlaceMedia[] = place?.media ?? [];
  const reviews: any[] = (place?.reviews_preview ?? []).slice(0, 3);

  const savedPlaces = (savedRes as any)?.data?.data ?? (savedRes as any)?.data ?? [];
  const isInitiallySaved = savedPlaces.some((s: any) => s.place_id === id || s.id === id);
  const globalSavedState = useSavedStore((s) => s.savedPlaceIds[id!]);
  const isSaved = globalSavedState !== undefined ? globalSavedState : isInitiallySaved;
  const toggleSaved = useSavedStore((s) => s.toggleSaved);

  useEffect(() => {
    if (id) {
      logActivity({ place_id: id, event_type: 'view' });
    }
  }, [id, logActivity]);

  const rating = Number(place?.metadata?.average_rating ?? place?.google_rating ?? 0);
  const reviewCount = Number(place?.metadata?.review_count ?? place?.google_review_count ?? 0);
  const heroImages = mediaItems.filter((m) => m.media_type === 'photo' || !m.media_type);
  const visitDuration = formatVisitDuration(
    place?.metadata?.visit_duration_min,
    place?.metadata?.visit_duration_max,
  );
  const areaLabel = place?.city ?? place?.state ?? place?.country ?? 'Mumbai';

  const handleSaveToggle = useCallback(() => {
    const nextState = !isSaved;
    toggleSaved(id!, nextState);
    if (!nextState) {
      unsavePlace(id!);
    } else {
      savePlace(id!);
    }
  }, [isSaved, id, savePlace, unsavePlace, toggleSaved]);

  const router = useRouter();
  const setDestination = useNavStore((s) => s.setDestination);
  // In-app walking navigation (3D or camera AR) instead of handing off to Google Maps.
  const handleNavigate = useCallback(() => {
    if (!place) return;
    setDestination(toNavPlace(place));
    router.push('/nav/route');
  }, [place, setDestination, router]);

  return {
    isPending,
    isError,
    error,
    refetch,
    place,
    themes,
    facilities,
    mediaItems,
    reviews,
    heroImages,
    rating,
    reviewCount,
    visitDuration,
    areaLabel,
    isSaved,
    descriptionExpanded,
    setDescriptionExpanded,
    carouselIndex,
    setCarouselIndex,
    voteTheme,
    setVoteTheme,
    handleSaveToggle,
    handleNavigate,
  };
}
