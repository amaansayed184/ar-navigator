import { apiClient } from '@/services/api';
import {
  User,
  UserPreferences,
  UserReputation,
  UpdateProfileRequest,
  UpsertPreferencesRequest,
  ThemeAffinity,
  ApiSuccess,
} from '@/types/api';

export async function getMe(): Promise<ApiSuccess<User>> {
  const { data } = await apiClient.get('/users/me');
  return data;
}

export async function updateProfile(body: UpdateProfileRequest): Promise<ApiSuccess<User>> {
  const { data } = await apiClient.patch('/users/me', body);
  return data;
}

export async function deleteAccount(): Promise<ApiSuccess<null>> {
  const { data } = await apiClient.delete('/users/me');
  return data;
}

export async function getPreferences(): Promise<ApiSuccess<UserPreferences>> {
  const { data } = await apiClient.get('/users/me/preferences');
  return data;
}

export async function upsertPreferences(
  body: UpsertPreferencesRequest,
): Promise<ApiSuccess<UserPreferences>> {
  const { data } = await apiClient.put('/users/me/preferences', body);
  return data;
}

export async function getReputation(): Promise<ApiSuccess<UserReputation>> {
  const { data } = await apiClient.get('/users/me/reputation');
  return data;
}

export async function getUserReputation(userId: string): Promise<ApiSuccess<UserReputation>> {
  const { data } = await apiClient.get(`/users/${userId}/reputation`);
  return data;
}

// Explicit per-theme interest weights (0-1) — distinct from UserPreferences
// (transport/budget/language settings above). Drives recommendations;
// user-set here always overwrites any behavior-inferred weight (source: 'user').
export async function getThemeAffinity(): Promise<ApiSuccess<ThemeAffinity[]>> {
  const { data } = await apiClient.get('/users/me/theme-affinity');
  return data;
}

export async function setThemeAffinity(
  themeId: string,
  weight: number,
): Promise<ApiSuccess<ThemeAffinity>> {
  const { data } = await apiClient.put(`/users/me/theme-affinity/${themeId}`, { weight });
  return data;
}
