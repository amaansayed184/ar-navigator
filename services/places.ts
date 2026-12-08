import { apiClient } from '@/services/api';
import {
  Place,
  PaginatedResponse,
  PlaceThemeResponse,
  Facility,
  PlaceTransportResponse,
  PlaceDetailAggregate,
  ApiSuccess,
  SavedStatusResponse,
  NearbyBboxParams,
} from '@/types/api';

export async function getPlace(id: string, signal?: AbortSignal): Promise<ApiSuccess<Place>> {
  const { data } = await apiClient.get(`/places/${id}`, { signal, timeout: 15_000 });
  return data;
}

// Combined place-detail response (themes/facilities/transport hubs/reviews
// preview/media/theme-votes in one call) — GET /places/:id/detail.
export async function getPlaceDetail(
  id: string,
  signal?: AbortSignal,
): Promise<ApiSuccess<PlaceDetailAggregate>> {
  const { data } = await apiClient.get(`/places/${id}/detail`, { signal, timeout: 15_000 });
  return data;
}

export async function searchPlaces(
  params: {
    q: string;
    page?: number;
    limit?: number;
  },
  signal?: AbortSignal,
): Promise<ApiSuccess<PaginatedResponse<Place>>> {
  const { data } = await apiClient.get('/places/search', { params, signal, timeout: 15_000 });
  return data;
}

export async function listPlaces(
  params?: Record<string, any>,
  signal?: AbortSignal,
): Promise<ApiSuccess<PaginatedResponse<Place>>> {
  const { data } = await apiClient.get('/places', { params, signal, timeout: 15_000 });
  return data;
}

export type NearbyParams = (
  { lat: number; lng: number; radius_m?: number; category_id?: string } | NearbyBboxParams
) & { /** page size, 1-100 (backend default 20) */ limit?: number };

export async function getNearby(
  params: NearbyParams,
  signal?: AbortSignal,
): Promise<ApiSuccess<PaginatedResponse<Place>>> {
  const { data } = await apiClient.get('/places/nearby', { params, signal, timeout: 15_000 });
  return data;
}

export async function getPlaceThemes(id: string): Promise<ApiSuccess<PlaceThemeResponse[]>> {
  const { data } = await apiClient.get(`/places/${id}/themes`);
  return data;
}

export async function getPlaceFacilities(id: string): Promise<ApiSuccess<Facility[]>> {
  const { data } = await apiClient.get(`/places/${id}/facilities`);
  return data;
}

export async function getPlaceMedia(id: string): Promise<ApiSuccess<any[]>> {
  const { data } = await apiClient.get(`/places/${id}/media`);
  return data;
}

export async function getPlaceTransport(id: string): Promise<ApiSuccess<PlaceTransportResponse[]>> {
  const { data } = await apiClient.get(`/places/${id}/transport`);
  return data;
}

export async function savePlace(id: string): Promise<ApiSuccess<SavedStatusResponse>> {
  const { data } = await apiClient.post(`/places/${id}/save`);
  return data;
}

export async function unsavePlace(id: string): Promise<ApiSuccess<SavedStatusResponse>> {
  const { data } = await apiClient.delete(`/places/${id}/save`);
  return data;
}

export async function getSavedPlaces(params?: {
  page?: number;
  limit?: number;
}): Promise<ApiSuccess<PaginatedResponse<Place>>> {
  const { data } = await apiClient.get('/users/me/saved', { params });
  return data;
}
