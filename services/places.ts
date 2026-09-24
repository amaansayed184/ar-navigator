import { Platform } from 'react-native';

import type { LatLng } from '@/core/route/types';
import type { Place } from '@/types/navigation';

/**
 * Place search WITHOUT Google: Nominatim (OpenStreetMap geocoder, no key, max ~1 request/second).
 * In IPD-27 this is replaced by the backend's places search (`GET /places`, `/places/nearby`).
 */
const NOMINATIM = 'https://nominatim.openstreetmap.org';
// Nominatim's usage policy asks for an identifying User-Agent; browsers don't allow setting it.
const HEADERS: Record<string, string> =
  Platform.OS === 'web' ? {} : { 'User-Agent': 'IPD27-ARNavigator/0.1 (prototype)' };

interface NominatimRow {
  place_id: number;
  lat: string;
  lon: string;
  name?: string;
  display_name: string;
  category?: string;
  type?: string;
  address?: { city?: string; town?: string };
}

function toPlace(r: NominatimRow, source: Place['source']): Place {
  const parts = r.display_name.split(',').map((p) => p.trim());
  return {
    id: `osm-${r.place_id}`,
    name: r.name || parts[0] || 'Unnamed place',
    address: parts.slice(1, 4).join(', ') || null,
    city: r.address?.city ?? r.address?.town ?? null,
    latitude: Number(r.lat),
    longitude: Number(r.lon),
    category: r.type ?? r.category ?? null,
    source,
  };
}

export async function searchPlaces(
  query: string,
  near: LatLng | null,
  signal?: AbortSignal,
): Promise<Place[]> {
  const params = new URLSearchParams({
    q: query,
    format: 'jsonv2',
    limit: '8',
    addressdetails: '1',
  });
  if (near) {
    const d = 0.08; // ~8 km box around the user: preferred, not a hard bound
    params.set('viewbox', `${near.lng - d},${near.lat + d},${near.lng + d},${near.lat - d}`);
  }
  const res = await fetch(`${NOMINATIM}/search?${params}`, { signal, headers: HEADERS });
  if (!res.ok) throw new Error(`Search service error (${res.status})`);
  return ((await res.json()) as NominatimRow[]).map((r) => toPlace(r, 'search'));
}
