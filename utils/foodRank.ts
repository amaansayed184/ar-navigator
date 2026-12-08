/**
 * "Good food places": which categories count as food, and how to rank them.
 *
 * The app's own ratings are all empty until people review places, so ranking uses the Google
 * rating and review count stored with each place. A plain rating sort would put a 5.0 with three
 * reviews on top, so the score is rating x ln(1 + reviews): a 4.5 with 5,000 reviews beats a 4.9
 * with 20. Places with fewer than MIN_REVIEWS reviews are listed after the well-reviewed ones.
 * For walking navigation, places within WALK_RANGE_M come before everything farther away.
 */

/** Category names (as stored in the database) that are about eating and drinking. */
export const FOOD_CATEGORY_NAMES = [
  'Restaurant',
  'Cafe',
  'Bakery',
  'Dessert',
  'Fast Food',
] as const;

export const MIN_REVIEWS = 50;
export const WALK_RANGE_M = 3000;

export interface Rankable {
  latitude: number;
  longitude: number;
  google_rating?: number | null;
  google_review_count?: number | null;
}

export function isFoodCategory(name: string | null | undefined): boolean {
  return !!name && (FOOD_CATEGORY_NAMES as readonly string[]).includes(name);
}

/** Higher is better; 0 when the place has no rating. */
export function qualityScore(p: Rankable): number {
  const rating = p.google_rating ?? 0;
  const reviews = p.google_review_count ?? 0;
  return rating > 0 ? rating * Math.log(1 + reviews) : 0;
}

/** Straight-line distance in metres (equirectangular; fine at city scale). */
export function distanceM(
  a: { lat: number; lng: number },
  b: { latitude: number; longitude: number },
): number {
  const R = 6_371_000;
  const dLat = ((b.latitude - a.lat) * Math.PI) / 180;
  const dLng = (((b.longitude - a.lng) * Math.PI) / 180) * Math.cos((a.lat * Math.PI) / 180);
  return R * Math.hypot(dLat, dLng);
}

/**
 * Best first: within walking range, then well-reviewed, then by quality score (distance breaks
 * ties). `from` is the user's position; without it only quality is used.
 */
export function rankFood<T extends Rankable>(
  places: T[],
  from?: { lat: number; lng: number } | null,
): T[] {
  const keyed = places.map((p) => ({
    p,
    near: from ? distanceM(from, p) <= WALK_RANGE_M : true,
    trusted: (p.google_review_count ?? 0) >= MIN_REVIEWS,
    score: qualityScore(p),
    dist: from ? distanceM(from, p) : 0,
  }));
  keyed.sort(
    (a, b) =>
      Number(b.near) - Number(a.near) ||
      Number(b.trusted) - Number(a.trusted) ||
      b.score - a.score ||
      a.dist - b.dist,
  );
  return keyed.map((k) => k.p);
}

/** Merge lists of places, keeping the first occurrence of each id. */
export function mergeById<T extends { id: string }>(lists: T[][]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const list of lists) {
    for (const p of list) {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        out.push(p);
      }
    }
  }
  return out;
}
