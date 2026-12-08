import { apiClient } from '@/services/api';
import {
  ApiSuccess,
  UserListResponse,
  CastThemeVoteRequest,
  ThemeVoteWithPlace,
} from '@/types/api';

// Aggregated vote totals per theme for a place (public — no auth needed to view).
export async function getPlaceThemeVotes(
  placeId: string,
): Promise<ApiSuccess<{ theme_id: string; total_weight: number; vote_count: number }[]>> {
  const { data } = await apiClient.get(`/places/${placeId}/theme-votes`);
  return data;
}

// Upserts the current user's vote for a theme on a place.
export async function castThemeVote(placeId: string, body: CastThemeVoteRequest) {
  const { data } = await apiClient.post(`/places/${placeId}/theme-votes`, body);
  return data;
}

export async function deleteThemeVote(placeId: string, voteId: string): Promise<ApiSuccess<null>> {
  const { data } = await apiClient.delete(`/places/${placeId}/theme-votes/${voteId}`);
  return data;
}

export async function getUserThemeVotes(params?: {
  page?: number;
  limit?: number;
}): Promise<UserListResponse<ThemeVoteWithPlace>> {
  const { data } = await apiClient.get('/users/me/theme-votes', { params });
  return data;
}
