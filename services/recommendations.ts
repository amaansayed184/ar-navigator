import { apiClient } from '@/services/api';
import { AiRecommendResponse, AiPlanResponse, AiPlanRequest, ApiSuccess } from '@/types/api';

export async function getPersonalized(
  params?: Record<string, any>,
  signal?: AbortSignal,
): Promise<ApiSuccess<AiRecommendResponse>> {
  // NOTE: was '/recommendations/personalized', which doesn't exist on the
  // backend (404, silently empty results) — the real route is best-right-now.
  const { data } = await apiClient.get('/recommendations/best-right-now', {
    params,
    signal,
    timeout: 15_000,
  });
  return data;
}

export async function getHiddenGems(
  params?: Record<string, any>,
  signal?: AbortSignal,
): Promise<ApiSuccess<AiRecommendResponse>> {
  const { data } = await apiClient.get('/recommendations/hidden-gems', {
    params,
    signal,
    timeout: 15_000,
  });
  return data;
}

export async function generateItinerary(
  params: AiPlanRequest,
): Promise<ApiSuccess<AiPlanResponse>> {
  const { data } = await apiClient.post('/ai/plan', params);
  return data;
}
