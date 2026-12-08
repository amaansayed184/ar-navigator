import { useQuery } from '@tanstack/react-query';
import { getThemes, getCategories, getAreas, getFacilities } from '@/services/meta';

const STALE_TIME = Infinity;

export function useThemes() {
  return useQuery({
    queryKey: ['meta', 'themes'],
    queryFn: () => getThemes(),
    staleTime: STALE_TIME,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ['meta', 'categories'],
    queryFn: () => getCategories(),
    staleTime: STALE_TIME,
  });
}

export function useAreas() {
  return useQuery({
    queryKey: ['meta', 'areas'],
    queryFn: () => getAreas(),
    staleTime: STALE_TIME,
  });
}

export function useFacilities() {
  return useQuery({
    queryKey: ['meta', 'facilities'],
    queryFn: () => getFacilities(),
    staleTime: STALE_TIME,
  });
}
