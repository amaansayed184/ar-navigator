import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { createSuggestion, getUserSuggestions } from '@/services/suggestions';
import type { CreateSuggestionRequest } from '@/types/api';

const USER_DATA_STALE_TIME = 5 * 60 * 1000;

export function useSuggestMetadata() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ placeId, body }: { placeId: string; body: CreateSuggestionRequest }) =>
      createSuggestion(placeId, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'suggestions'] });
    },
  });
}

export function useUserSuggestions(params?: { page?: number; limit?: number }) {
  return useQuery({
    queryKey: ['user', 'suggestions', params],
    queryFn: () => getUserSuggestions(params),
    staleTime: USER_DATA_STALE_TIME,
  });
}
