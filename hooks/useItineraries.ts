import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getItineraries,
  getItinerary,
  createItinerary,
  createItineraryWithPlaces,
  updateItinerary,
  deleteItinerary,
  getItineraryPlaces,
  addItineraryPlace,
  updateItineraryPlace,
  removeItineraryPlace,
} from '@/services/itineraries';
import type {
  AddItineraryPlaceRequest,
  CreateItineraryWithPlacesRequest,
  UpdateItineraryPlaceRequest,
  UpdateItineraryRequest,
} from '@/types/api';

export function useItineraries(params?: Record<string, any>) {
  return useQuery({
    queryKey: ['itineraries', params],
    queryFn: () => getItineraries(params),
  });
}

export function useItinerary(id: string) {
  return useQuery({
    queryKey: ['itineraries', id],
    queryFn: () => getItinerary(id),
    enabled: !!id,
  });
}

export function useCreateItinerary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createItinerary,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['itineraries'] });
    },
  });
}

// Atomic create — itinerary + its initial stops in one transactional call,
// for the manual-create flow.
export function useCreateItineraryWithPlaces() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateItineraryWithPlacesRequest) => createItineraryWithPlaces(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['itineraries'] });
    },
  });
}

export function useUpdateItinerary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateItineraryRequest }) =>
      updateItinerary(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['itineraries', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['itineraries'] });
    },
  });
}

export function useDeleteItinerary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteItinerary,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['itineraries'] });
    },
  });
}

export function useItineraryPlaces(id: string) {
  return useQuery({
    queryKey: ['itineraries', id, 'places'],
    queryFn: () => getItineraryPlaces(id),
    enabled: !!id,
  });
}

export function useAddItineraryPlace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ itineraryId, data }: { itineraryId: string; data: AddItineraryPlaceRequest }) =>
      addItineraryPlace(itineraryId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['itineraries', variables.itineraryId, 'places'] });
    },
  });
}

export function useUpdateItineraryPlace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      itineraryId,
      placeId,
      data,
    }: {
      itineraryId: string;
      placeId: string;
      data: UpdateItineraryPlaceRequest;
    }) => updateItineraryPlace(itineraryId, placeId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['itineraries', variables.itineraryId, 'places'] });
    },
  });
}

export function useRemoveItineraryPlace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ itineraryId, placeId }: { itineraryId: string; placeId: string }) =>
      removeItineraryPlace(itineraryId, placeId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['itineraries', variables.itineraryId, 'places'] });
    },
  });
}
