import { useQueries } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';

import { useCategories } from '@/hooks/useMeta';
import { foodQueryState } from '@/utils/foodQueryState';
import { getNearby } from '@/services/places';
import type { Place } from '@/types/place';
import { FOOD_CATEGORY_NAMES, mergeById, rankFood } from '@/utils/foodRank';

/** A place plus the name of its category (the places API only returns the category id). */
export type FoodPlace = Place & { category_name: string };

type Area =
  | { lat: number; lng: number; radius_m: number }
  | { bbox_west: number; bbox_south: number; bbox_east: number; bbox_north: number };

/**
 * Good food places in an area (a radius around a point, or a map viewport), best first.
 *
 * The nearby endpoint returns the nearest places first and caps each response at 100, so
 * fetching everything and dropping non-food on the phone would mostly return hospitals and
 * temples. Instead each food category is requested on its own (looked up by name from the
 * categories list, never hard-coded ids), then merged, de-duplicated and ranked.
 *
 * @param only  a single category name to show instead of all food categories
 * @param from  the user's position, for "within walking range first" ranking
 */
export function useFoodPlaces(
  area: Area,
  opts: {
    only?: string | null;
    from?: { lat: number; lng: number } | null;
    enabled?: boolean;
  } = {},
) {
  const categories = useCategories();
  const { data: categoriesRes, refetch: refetchCategories } = categories;
  const { only, from, enabled = true } = opts;

  const food = useMemo(() => {
    const all = (categoriesRes?.data ?? []) as { id: string; name: string }[];
    return all.filter((c) =>
      only ? c.name === only : (FOOD_CATEGORY_NAMES as readonly string[]).includes(c.name),
    );
  }, [categoriesRes, only]);

  const results = useQueries({
    queries: food.map((c) => ({
      queryKey: ['places', 'food', c.id, area],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        getNearby({ ...area, category_id: c.id, limit: 100 }, signal),
      enabled,
      staleTime: 5 * 60 * 1000,
    })),
  });

  // useQueries returns a new array each render; key the memo on the data it holds
  const dataKey = results.map((r) => r.dataUpdatedAt).join(',');
  const places = useMemo(() => {
    const lists = results.map((r, i) =>
      (((r.data as { data?: Place[] } | undefined)?.data ?? []) as Place[]).map((p): FoodPlace => ({
        ...p,
        category_name: food[i]!.name,
      })),
    );
    return rankFood(mergeById(lists), from);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataKey, food, from?.lat, from?.lng]);

  const refetch = useCallback(async () => {
    // Retrying places alone does nothing when loading categories failed first.
    await refetchCategories();
    return Promise.all(results.map((r) => r.refetch()));
  }, [refetchCategories, results]);

  return {
    places,
    ...foodQueryState(categories, results, enabled),
    refetch,
  };
}
