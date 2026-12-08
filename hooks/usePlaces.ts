import { useQuery, useQueries, keepPreviousData } from '@tanstack/react-query';
import {
  getPlace,
  searchPlaces,
  listPlaces,
  getNearby,
  type NearbyParams,
} from '@/services/places';

const STALE_TIME = 10 * 60 * 1000;

export function usePlace(id: string) {
  return useQuery({
    queryKey: ['place', id],
    queryFn: ({ signal }) => getPlace(id, signal),
    staleTime: STALE_TIME,
  });
}

// Fetches several places in parallel by id, sharing cache entries with
// usePlace (same queryKey shape) — used to hydrate the manual-create
// itinerary flow when it's seeded with place ids (Saved's bulk "Add to
// itinerary" action).
export function usePlacesByIds(ids: string[]) {
  return useQueries({
    queries: ids.map((id) => ({
      queryKey: ['place', id],
      queryFn: ({ signal }) => getPlace(id, signal),
      staleTime: STALE_TIME,
    })),
  });
}

export interface PlacesQueryParams {
  q?: string;
  category_id?: string;
  area_id?: string;
  page?: number;
  limit?: number;
}

export function usePlaces(params: PlacesQueryParams = {}) {
  // Backend has two separate endpoints:
  // - /places/search  → text search (q, min 2 chars)
  // - /places         → filter browse (category_id, area_id)
  const hasTextQuery = !!(params.q && params.q.length >= 2);
  const hasFilterOnly = !!(params.category_id || params.area_id);
  const isEnabled = hasTextQuery || hasFilterOnly;

  return useQuery({
    queryKey: ['places', 'search', params],
    queryFn: ({ signal }) =>
      hasTextQuery
        ? searchPlaces({ q: params.q!, page: params.page, limit: params.limit }, signal)
        : listPlaces(
            {
              category_id: params.category_id,
              area_id: params.area_id,
              page: params.page,
              limit: params.limit,
            },
            signal,
          ),
    enabled: isEnabled,
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
  });
}

// Accepts either radius mode ({lat, lng, radius_m?, category_id?}) or viewport
// mode ({bbox_west, bbox_south, bbox_east, bbox_north, category_id?}) — see
// NearbyParams. Exactly one mode should be passed, matching the backend's
// GET /places/nearby contract.
export function useNearby(params: NearbyParams) {
  return useQuery({
    queryKey: ['places', 'nearby', params],
    queryFn: ({ signal }) => getNearby(params, signal),
    staleTime: STALE_TIME,
  });
}
