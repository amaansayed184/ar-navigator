import type { Place as NavPlace } from '@/types/navigation';

/** Minimal shape shared by IPD-27 places (API) and itinerary stops. */
export interface PlaceLike {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  short_description?: string | null;
  address?: string | null;
  city?: string | null;
  google_rating?: number | string | null;
  google_review_count?: number | string | null;
  /** category name, when known (e.g. 'Cafe') */
  category_name?: string | null;
}

/** An IPD-27 place as a navigation destination. */
export function toNavPlace(p: PlaceLike): NavPlace {
  return {
    id: p.id,
    name: p.name,
    latitude: Number(p.latitude),
    longitude: Number(p.longitude),
    short_description: p.short_description ?? null,
    address: p.address ?? null,
    city: p.city ?? null,
    category: p.category_name ? p.category_name.toLowerCase().replace(/\s+/g, '_') : null,
    rating: finiteNumber(p.google_rating),
    reviewCount: finiteNumber(p.google_review_count),
    source: 'ipd27',
  };
}

export function finiteNumber(value: unknown): number | null {
  if (value == null || value === '' || typeof value === 'boolean') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}
