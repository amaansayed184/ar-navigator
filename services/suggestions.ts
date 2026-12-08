import { apiClient } from '@/services/api';
import {
  ApiSuccess,
  UserListResponse,
  CreateSuggestionRequest,
  Suggestion,
  SuggestionWithPlace,
} from '@/types/api';

export async function createSuggestion(
  placeId: string,
  body: CreateSuggestionRequest,
): Promise<ApiSuccess<Suggestion>> {
  const { data } = await apiClient.post(`/places/${placeId}/suggestions`, body);
  return data;
}

export async function getUserSuggestions(params?: {
  page?: number;
  limit?: number;
}): Promise<UserListResponse<SuggestionWithPlace>> {
  const { data } = await apiClient.get('/users/me/suggestions', { params });
  return data;
}
