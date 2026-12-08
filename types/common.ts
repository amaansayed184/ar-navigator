export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  has_more: boolean;
}

export interface ApiSuccess<T> {
  success: boolean;
  data: T;
}

// Several "list my own X" endpoints (GET /users/me/reviews, /theme-votes,
// /suggestions) respond via apiSuccess(data, {page, limit}) — i.e. meta sits
// alongside data, not total/has_more nested inside it — so they don't fit
// ApiSuccess<PaginatedResponse<T>>. This is the actual wire shape for those.
export interface UserListResponse<T> {
  success: boolean;
  data: T[];
  meta: { page: number; limit: number };
}
