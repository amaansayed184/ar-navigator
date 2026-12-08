import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getSavedPlaces, savePlace, unsavePlace } from '@/services/places';

const STALE_TIME = 10 * 60 * 1000;

export function useSavedPlaces(params?: { page?: number; limit?: number }) {
  return useQuery({
    queryKey: ['places', 'saved', params],
    queryFn: () => getSavedPlaces(params),
    staleTime: STALE_TIME,
  });
}

export function useSavePlace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => savePlace(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['places', 'saved'] });
      // Store previous logic omitted for brevity, basic fallback setup
      const previous = queryClient.getQueryData(['places', 'saved']);
      return { previous };
    },
    onError: (err, id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['places', 'saved'], context.previous);
      }
    },
    onSettled: (data, err, id) => {
      queryClient.invalidateQueries({ queryKey: ['places', 'saved'] });
      queryClient.invalidateQueries({ queryKey: ['place', id] });
    },
  });
}

export function useUnsavePlace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => unsavePlace(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['places', 'saved'] });
      const previous = queryClient.getQueryData(['places', 'saved']);
      return { previous };
    },
    onError: (err, id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['places', 'saved'], context.previous);
      }
    },
    onSettled: (data, err, id) => {
      queryClient.invalidateQueries({ queryKey: ['places', 'saved'] });
      queryClient.invalidateQueries({ queryKey: ['place', id] });
    },
  });
}
