import type { LatLng } from '@/core/route/types';
import type { WalkingRoute } from '@/types/navigation';

import { maneuverKind, stepInstruction, type OsrmStep } from './instructions';

/**
 * Walking directions WITHOUT Google: FOSSGIS OSRM "routed-foot" (OpenStreetMap data, no API key).
 * Fine for a prototype (fair-use, rate-limited). In IPD-27 this is the one function to swap for
 * a call to the IPD-27 backend (which can keep using Google server-side, or a self-hosted OSRM).
 */
const OSRM_FOOT = 'https://routing.openstreetmap.de/routed-foot/route/v1/driving';

export async function fetchWalkingRoute(
  origin: LatLng,
  destination: LatLng,
  signal?: AbortSignal,
): Promise<WalkingRoute> {
  const url =
    `${OSRM_FOOT}/${origin.lng},${origin.lat};${destination.lng},${destination.lat}` +
    '?overview=full&geometries=geojson&steps=true';
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Routing service error (${res.status})`);
  const data = (await res.json()) as {
    code: string;
    message?: string;
    routes?: {
      distance: number;
      duration: number;
      geometry: { coordinates: [number, number][] };
      legs: { steps: OsrmStep[] }[];
    }[];
  };
  const route = data.routes?.[0];
  if (data.code !== 'Ok' || !route) throw new Error(data.message ?? 'No walking route found');

  return {
    origin,
    destination,
    coordinates: route.geometry.coordinates.map(([lng, lat]) => ({ lat, lng })),
    steps: (route.legs[0]?.steps ?? []).map((s) => ({
      instruction: stepInstruction(s),
      maneuver: maneuverKind(s),
      streetName: s.name ?? '',
      distanceMeters: s.distance,
      location: { lat: s.maneuver.location[1], lng: s.maneuver.location[0] },
    })),
    distanceMeters: route.distance,
    durationSeconds: route.duration,
    provider: 'OpenStreetMap · OSRM',
  };
}
