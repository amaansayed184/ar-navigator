import { describe, expect, it } from 'vitest';
import { finiteNumber, toNavPlace } from './navPlace';

describe('navigation destination API values', () => {
  it('formats database numeric strings without crashing the destination row', () => {
    const place = toNavPlace({
      id: 'cafe',
      name: 'Cafe',
      latitude: 19.1071,
      longitude: 72.8371,
      google_rating: '4.4',
      google_review_count: '239',
    });
    expect(place.rating?.toFixed(1)).toBe('4.4');
    expect(place.reviewCount).toBe(239);
  });
  it('treats absent and invalid ratings as unavailable rather than NaN', () => {
    for (const value of [null, undefined, '', 'unknown', Infinity, true]) {
      expect(finiteNumber(value)).toBeNull();
    }
    expect(finiteNumber(0)).toBe(0);
    expect(finiteNumber('4.8')).toBe(4.8);
  });
});
