import { apiClient } from './api';
import {
  ApiSuccess,
  PaginatedResponse,
  Itinerary,
  ItineraryPlace,
  CreateItineraryRequest,
  UpdateItineraryRequest,
  CreateItineraryWithPlacesRequest,
  AddItineraryPlaceRequest,
  UpdateItineraryPlaceRequest,
} from '@/types/api';

export async function getItineraries(params?: Record<string, any>) {
  const response = await apiClient.get<ApiSuccess<PaginatedResponse<Itinerary>>>(
    '/users/me/itineraries',
    { params },
  );
  return response.data;
}

export async function getItinerary(id: string) {
  const response = await apiClient.get<ApiSuccess<Itinerary>>(`/itineraries/${id}`);
  return response.data;
}

export async function createItinerary(data: CreateItineraryRequest) {
  const response = await apiClient.post<ApiSuccess<Itinerary>>('/itineraries', data);
  return response.data;
}

// Atomic create — itinerary + its initial stops in one transactional call.
export async function createItineraryWithPlaces(data: CreateItineraryWithPlacesRequest) {
  const response = await apiClient.post<ApiSuccess<Itinerary>>('/itineraries/with-places', data);
  return response.data;
}

export async function updateItinerary(id: string, data: UpdateItineraryRequest) {
  const response = await apiClient.patch<ApiSuccess<Itinerary>>(`/itineraries/${id}`, data);
  return response.data;
}

export async function deleteItinerary(id: string) {
  const response = await apiClient.delete<ApiSuccess<null>>(`/itineraries/${id}`);
  return response.data;
}

export async function getItineraryPlaces(itineraryId: string) {
  const response = await apiClient.get<ApiSuccess<ItineraryPlace[]>>(
    `/itineraries/${itineraryId}/places`,
  );
  return response.data;
}

export async function addItineraryPlace(itineraryId: string, data: AddItineraryPlaceRequest) {
  const response = await apiClient.post<ApiSuccess<ItineraryPlace>>(
    `/itineraries/${itineraryId}/places`,
    data,
  );
  return response.data;
}

export async function updateItineraryPlace(
  itineraryId: string,
  placeId: string,
  data: UpdateItineraryPlaceRequest,
) {
  const response = await apiClient.patch<ApiSuccess<ItineraryPlace>>(
    `/itineraries/${itineraryId}/places/${placeId}`,
    data,
  );
  return response.data;
}

export async function removeItineraryPlace(itineraryId: string, placeId: string) {
  const response = await apiClient.delete<ApiSuccess<null>>(
    `/itineraries/${itineraryId}/places/${placeId}`,
  );
  return response.data;
}
