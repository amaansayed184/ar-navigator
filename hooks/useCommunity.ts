import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  getPlaceReviews,
  createReview,
  updateReview,
  deleteReview,
  incrementHelpfulCount,
  decrementHelpfulCount,
  getMyReviewForPlace,
  getUserReviews,
} from '@/services/reviews';
import { castThemeVote, getUserThemeVotes } from '@/services/community';
import type {
  CreateReviewRequest,
  UpdateReviewRequest,
  CastThemeVoteRequest,
  PlaceDetailAggregate,
  ApiSuccess,
  Review,
} from '@/types/api';

const STALE_TIME = 5 * 60 * 1000;
const USER_DATA_STALE_TIME = 5 * 60 * 1000;
const REVIEWS_PAGE_SIZE = 10;
// place_metadata's average_rating/review_count are denormalized and kept in
// sync via a DB trigger on insert — refetching the place-detail aggregate
// immediately after the POST can race that and come back with the
// pre-review numbers. Give it a moment before reconciling with the server.
const AGGREGATE_SETTLE_DELAY = 2500;

export function usePlaceReviews(placeId: string) {
  return useInfiniteQuery({
    queryKey: ['reviews', 'place', placeId],
    queryFn: ({ pageParam = 1 }) =>
      getPlaceReviews(placeId, pageParam as number, REVIEWS_PAGE_SIZE),
    getNextPageParam: (lastPage, allPages) => {
      // GET /places/:id/reviews never returns a total count, so infer more
      // pages exist only if the last page came back full.
      return lastPage.data.length === REVIEWS_PAGE_SIZE ? allPages.length + 1 : undefined;
    },
    initialPageParam: 1,
    staleTime: STALE_TIME,
    enabled: !!placeId,
  });
}

// Whether/what the current user has already reviewed this place — check
// before showing the review form so it can pre-fill and PATCH instead of
// hitting the one-review-per-user-per-place conflict on POST.
export function useMyReviewForPlace(placeId: string) {
  return useQuery({
    queryKey: ['place', placeId, 'reviews', 'me'],
    queryFn: () => getMyReviewForPlace(placeId),
    staleTime: STALE_TIME,
    enabled: !!placeId,
  });
}

export function useCreateReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ placeId, body }: { placeId: string; body: CreateReviewRequest }) =>
      createReview(placeId, body),
    onSuccess: (res, variables) => {
      const newReview = res.data;
      const detailKey = ['place', variables.placeId, 'detail'];

      // The review row itself is authoritative the moment the POST resolves
      // (the insert already committed), so patch it into the place-detail
      // cache directly for an instant update instead of waiting on a
      // refetch. average_rating/review_count get the same treatment via a
      // local recompute, since those are what's most likely to still be
      // mid-trigger on the server right after the insert.
      queryClient.setQueryData(detailKey, (old?: ApiSuccess<PlaceDetailAggregate>) => {
        if (!old?.data) return old;
        const place = old.data;
        const prevCount = place.metadata?.review_count ?? 0;
        const prevAvg = place.metadata?.average_rating ?? 0;
        const nextCount = prevCount + 1;
        const nextAvg = (prevAvg * prevCount + newReview.rating) / nextCount;

        return {
          ...old,
          data: {
            ...place,
            reviews_preview: [newReview, ...place.reviews_preview].slice(0, 3),
            reviews_total: place.reviews_total + 1,
            metadata: place.metadata && {
              ...place.metadata,
              review_count: nextCount,
              average_rating: nextAvg,
            },
          },
        };
      });

      queryClient.invalidateQueries({ queryKey: ['reviews', 'place', variables.placeId] });
      queryClient.invalidateQueries({ queryKey: ['place', variables.placeId, 'reviews', 'me'] });
      queryClient.invalidateQueries({ queryKey: ['user', 'reputation'] }); // Reviews increase reputation

      // Reconcile the optimistic patch above with the server once the DB
      // trigger has had a chance to settle, rather than racing it.
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: detailKey });
      }, AGGREGATE_SETTLE_DELAY);
    },
  });
}

export function useUpdateReview() {
  const queryClient = useQueryClient();
  return useMutation({
    // placeId isn't part of the PATCH request itself (the review id is
    // enough for that) — it's only here so the cache keys that are scoped
    // by place, not review id, can be invalidated below.
    mutationFn: ({ id, body }: { id: string; placeId: string; body: UpdateReviewRequest }) =>
      updateReview(id, body),
    onSuccess: (_, variables) => {
      const detailKey = ['place', variables.placeId, 'detail'];

      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      queryClient.invalidateQueries({ queryKey: ['place', variables.placeId, 'reviews', 'me'] });

      // Same reasoning as useCreateReview: a changed rating re-fires the
      // average_rating/review_count trigger, so give it a moment before
      // refetching the place-detail aggregate rather than racing it.
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: detailKey });
      }, AGGREGATE_SETTLE_DELAY);
    },
  });
}

export function useDeleteReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteReview(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
    },
  });
}

// Shared by useIncrementHelpful/useDecrementHelpful — same optimistic-patch
// shape either way, only the mutationFn and the count delta differ.
function useHelpfulMutation(
  delta: 1 | -1,
  mutationFn: (id: string) => Promise<ApiSuccess<Review>>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    // placeId isn't part of the request — it's only here so the place-detail
    // cache (where Place Detail's reviews_preview actually lives) can be
    // patched optimistically below.
    mutationFn: ({ id }: { id: string; placeId: string }) => mutationFn(id),
    onMutate: async ({ id, placeId }) => {
      const detailKey = ['place', placeId, 'detail'];
      await queryClient.cancelQueries({ queryKey: detailKey });
      const previous = queryClient.getQueryData<ApiSuccess<PlaceDetailAggregate>>(detailKey);

      // Plain counter +/-1, no DB trigger to race — safe to apply
      // immediately rather than waiting on a refetch.
      queryClient.setQueryData(detailKey, (old?: ApiSuccess<PlaceDetailAggregate>) => {
        if (!old?.data) return old;
        return {
          ...old,
          data: {
            ...old.data,
            reviews_preview: old.data.reviews_preview.map((r) =>
              r.id === id ? { ...r, helpful_count: Math.max(0, r.helpful_count + delta) } : r,
            ),
          },
        };
      });

      return { previous, detailKey };
    },
    onError: (_err, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(context.detailKey, context.previous);
      }
    },
    onSuccess: (_res, variables) => {
      queryClient.invalidateQueries({ queryKey: ['reviews', 'place', variables.placeId] });
    },
  });
}

export function useIncrementHelpful() {
  return useHelpfulMutation(1, incrementHelpfulCount);
}

// Undo a helpful mark. There's no per-user helpful-votes table server-side,
// so this is purely a client-side "you already marked this in this session"
// affordance — the caller is responsible for only offering it after a
// successful increment.
export function useDecrementHelpful() {
  return useHelpfulMutation(-1, decrementHelpfulCount);
}

export function useVoteTheme() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ placeId, body }: { placeId: string; body: CastThemeVoteRequest }) =>
      castThemeVote(placeId, body),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['place', variables.placeId, 'theme-votes'] });
      queryClient.invalidateQueries({ queryKey: ['user', 'theme-votes'] });
    },
  });
}

export function useUserThemeVotes(params?: { page?: number; limit?: number }) {
  return useQuery({
    queryKey: ['user', 'theme-votes', params],
    queryFn: () => getUserThemeVotes(params),
    staleTime: USER_DATA_STALE_TIME,
  });
}

export function useUserReviews(params?: { page?: number; limit?: number }) {
  return useQuery({
    queryKey: ['user', 'reviews', params],
    queryFn: () => getUserReviews(params),
    staleTime: USER_DATA_STALE_TIME,
  });
}
