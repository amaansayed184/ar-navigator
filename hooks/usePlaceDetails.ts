import { useQuery } from '@tanstack/react-query';
import {
  getPlaceThemes,
  getPlaceFacilities,
  getPlaceMedia,
  getPlaceTransport,
  getPlaceDetail,
} from '@/services/places';

const STALE_TIME = 10 * 60 * 1000;

// Combined place-detail call — replaces the individual usePlaceThemes/
// usePlaceFacilities/usePlaceMedia/usePlaceTransport calls below for the main
// Place Detail screen (those hooks stay available for callers that only need
// one slice, e.g. a refetch after a suggestion is approved).
export function usePlaceDetail(id: string) {
  return useQuery({
    queryKey: ['place', id, 'detail'],
    queryFn: ({ signal }) => getPlaceDetail(id, signal),
    staleTime: STALE_TIME,
    enabled: !!id,
  });
}

export function usePlaceThemes(id: string) {
  return useQuery({
    queryKey: ['place', id, 'themes'],
    queryFn: () => getPlaceThemes(id),
    staleTime: STALE_TIME,
  });
}

export function usePlaceFacilities(id: string) {
  return useQuery({
    queryKey: ['place', id, 'facilities'],
    queryFn: () => getPlaceFacilities(id),
    staleTime: STALE_TIME,
  });
}

export function usePlaceMedia(id: string) {
  return useQuery({
    queryKey: ['place', id, 'media'],
    queryFn: () => getPlaceMedia(id),
    staleTime: STALE_TIME,
  });
}

export function usePlaceTransport(id: string) {
  return useQuery({
    queryKey: ['place', id, 'transport'],
    queryFn: () => getPlaceTransport(id),
    staleTime: STALE_TIME,
  });
}
