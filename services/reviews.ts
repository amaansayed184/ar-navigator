import { apiClient } from '@/services/api';
import {
  CreateReviewRequest,
  UpdateReviewRequest,
  Review,
  ReviewWithPlace,
  ApiSuccess,
  UserListResponse,
} from '@/types/api';

// The real wire shape for GET /places/:id/reviews (apiSuccess(data, {page, limit})
// on the backend) — NOT PaginatedResponse<T>, which assumes a `total`/`has_more`
// this endpoint never sends.
export interface ReviewsPage {
  success: boolean;
  data: Review[];
  meta: { page: number; limit: number };
}

export async function getPlaceReviews(placeId: string, page = 1, limit = 10): Promise<ReviewsPage> {
  const { data } = await apiClient.get(`/places/${placeId}/reviews`, {
    params: { page, limit },
  });
  return data;
}

export async function getUserReviews(params?: {
  page?: number;
  limit?: number;
}): Promise<UserListResponse<ReviewWithPlace>> {
  const { data } = await apiClient.get('/users/me/reviews', { params });
  return data;
}

export async function createReview(
  placeId: string,
  body: CreateReviewRequest,
): Promise<ApiSuccess<Review>> {
  const { data } = await apiClient.post(`/places/${placeId}/reviews`, body);
  return data;
}

// A user can only ever have one review per place — call this before showing
// the review form so it can pre-fill and PATCH instead of hitting that
// conflict on POST.
export async function getMyReviewForPlace(placeId: string): Promise<ApiSuccess<Review | null>> {
  const { data } = await apiClient.get(`/places/${placeId}/reviews/me`);
  return data;
}

export async function updateReview(
  id: string,
  body: UpdateReviewRequest,
): Promise<ApiSuccess<Review>> {
  const { data } = await apiClient.patch(`/reviews/${id}`, body);
  return data;
}

export async function deleteReview(id: string): Promise<ApiSuccess<null>> {
  const { data } = await apiClient.delete(`/reviews/${id}`);
  return data;
}

export async function incrementHelpfulCount(id: string): Promise<ApiSuccess<Review>> {
  const { data } = await apiClient.post(`/reviews/${id}/helpful`);
  return data;
}

// Undo a helpful mark. Symmetric with incrementHelpfulCount — there's no
// per-user helpful-votes table server-side, so the client is trusted to
// only call this after having called the increment itself.
export async function decrementHelpfulCount(id: string): Promise<ApiSuccess<Review>> {
  const { data } = await apiClient.delete(`/reviews/${id}/helpful`);
  return data;
}
