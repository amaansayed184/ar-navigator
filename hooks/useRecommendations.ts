import { useQuery, useMutation } from '@tanstack/react-query';
import { getPersonalized, getHiddenGems, generateItinerary } from '@/services/recommendations';
import { AiPlanRequest } from '@/types/api';

const STALE_TIME = 2 * 60 * 1000;

export function usePersonalized(params?: Record<string, any>, enabled = true) {
  return useQuery({
    queryKey: ['recommendations', 'personalized', params],
    queryFn: ({ signal }) => getPersonalized(params, signal),
    staleTime: STALE_TIME,
    enabled,
  });
}

export function useHiddenGems(params?: Record<string, any>, enabled = true) {
  return useQuery({
    queryKey: ['recommendations', 'hidden-gems', params],
    queryFn: ({ signal }) => getHiddenGems(params, signal),
    staleTime: STALE_TIME,
    enabled,
  });
}

export function useGenerateItinerary() {
  return useMutation({
    mutationFn: (params: AiPlanRequest) => generateItinerary(params),
  });
}
