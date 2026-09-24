import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import type { LatLng } from '@/core/route/types';
import { searchPlaces } from '@/services/places';

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

/** Debounced OSM place search (Nominatim allows ~1 request/second). */
export function usePlaceSearch(query: string, near: LatLng | null) {
  const q = useDebounced(query.trim(), 600);
  // round the bias point so small GPS updates don't create new queries
  const bias = near ? { lat: +near.lat.toFixed(2), lng: +near.lng.toFixed(2) } : null;
  return useQuery({
    queryKey: ['places', 'search', q, bias?.lat, bias?.lng],
    queryFn: ({ signal }) => searchPlaces(q, bias, signal),
    enabled: q.length >= 3,
    staleTime: 10 * 60 * 1000,
  });
}
