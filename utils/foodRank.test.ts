import { describe, expect, it } from 'vitest';

import {
  distanceM,
  isFoodCategory,
  mergeById,
  qualityScore,
  rankFood,
  WALK_RANGE_M,
} from './foodRank';

const here = { lat: 19.1071, lng: 72.8371 }; // DJ Sanghvi College
const at = (
  dLat: number,
  dLng: number,
  rating: number | null,
  reviews: number | null,
  id = '',
) => ({
  id,
  latitude: here.lat + dLat,
  longitude: here.lng + dLng,
  google_rating: rating,
  google_review_count: reviews,
});

describe('isFoodCategory', () => {
  it('knows the food categories', () => {
    for (const n of ['Restaurant', 'Cafe', 'Bakery', 'Dessert', 'Fast Food'])
      expect(isFoodCategory(n)).toBe(true);
    for (const n of ['Hospital', 'Temple', 'Pharmacy', '', null, undefined])
      expect(isFoodCategory(n)).toBe(false);
  });
});

describe('qualityScore', () => {
  it('rewards review volume, not just the rating', () => {
    expect(qualityScore(at(0, 0, 4.5, 5000))).toBeGreaterThan(qualityScore(at(0, 0, 4.9, 20)));
  });
  it('is 0 without a rating', () => {
    expect(qualityScore(at(0, 0, null, null))).toBe(0);
    expect(qualityScore(at(0, 0, 0, 900))).toBe(0);
  });
});

describe('distanceM', () => {
  it('is about 111 m per 0.001° of latitude', () => {
    expect(distanceM(here, { latitude: here.lat + 0.001, longitude: here.lng })).toBeCloseTo(
      111,
      -1,
    );
  });
});

describe('rankFood', () => {
  it('puts a 5.0 with 3 reviews below a 4.4 with 3000 reviews', () => {
    const r = rankFood([at(0.001, 0, 5, 3, 'tiny'), at(0.002, 0, 4.4, 3000, 'solid')], here);
    expect(r.map((p) => p.id)).toEqual(['solid', 'tiny']);
  });
  it('lists places within walking range first, even if farther ones score higher', () => {
    const far = at(0.1, 0, 4.9, 20000, 'far'); // ~11 km
    const close = at(0.005, 0, 4.0, 200, 'close'); // ~550 m
    expect(rankFood([far, close], here).map((p) => p.id)).toEqual(['close', 'far']);
    expect(distanceM(here, far)).toBeGreaterThan(WALK_RANGE_M);
  });
  it('ranks the whole list by quality when there is no position', () => {
    const r = rankFood([at(0, 0, 4.0, 100, 'a'), at(0, 0, 4.6, 4000, 'b')], null);
    expect(r.map((p) => p.id)).toEqual(['b', 'a']);
  });
  it('does not mutate its input', () => {
    const input = [at(0, 0, 4, 100, 'a'), at(0, 0, 4.8, 900, 'b')];
    rankFood(input, here);
    expect(input.map((p) => p.id)).toEqual(['a', 'b']);
  });
});

describe('mergeById', () => {
  it('drops duplicates, keeping the first', () => {
    const m = mergeById([
      [{ id: 'a' }, { id: 'b' }],
      [{ id: 'b' }, { id: 'c' }],
    ]);
    expect(m.map((p) => p.id)).toEqual(['a', 'b', 'c']);
  });
});
