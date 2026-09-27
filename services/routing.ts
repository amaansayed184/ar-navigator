import { decodePolyline } from '@/core/route/geo';
import type { LatLng } from '@/core/route/types';
import type { WalkingRoute } from '@/types/navigation';

import { maneuverKind, stepInstruction, valhallaManeuverKind, type OsrmStep } from './instructions';

/**
 * Walking directions WITHOUT Google, from two free OpenStreetMap routers (no API key):
 *  - FOSSGIS OSRM "routed-foot" (primary);
 *  - FOSSGIS Valhalla, pedestrian costing (backup).
 * The backup is started if the primary hasn't answered within HEDGE_MS (or fails), and the first
 * good answer wins — so a busy public server costs a few seconds, not a minute. In IPD-27 this is
 * the one function to swap for a call to the IPD-27 backend.
 */
const OSRM_FOOT = 'https://routing.openstreetmap.de/routed-foot/route/v1/driving';
const VALHALLA = 'https://valhalla1.openstreetmap.de/route';
const TIMEOUT_MS = 10_000;
const HEDGE_MS = 4_000;

/** fetch with a time limit that also follows the caller's abort signal */
async function fetchJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  const onAbort = () => ctrl.abort();
  signal.addEventListener('abort', onAbort);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`Routing service error (${res.status})`);
    return (await res.json()) as T;
  } catch (e) {
    if (ctrl.signal.aborted && !signal.aborted) throw new Error('Routing service timed out');
    throw e;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', onAbort);
  }
}

async function fetchOsrm(
  origin: LatLng,
  destination: LatLng,
  signal: AbortSignal,
): Promise<WalkingRoute> {
  const data = await fetchJson<{
    code: string;
    message?: string;
    routes?: {
      distance: number;
      duration: number;
      geometry: { coordinates: [number, number][] };
      legs: { steps: OsrmStep[] }[];
    }[];
  }>(
    `${OSRM_FOOT}/${origin.lng},${origin.lat};${destination.lng},${destination.lat}` +
      '?overview=full&geometries=geojson&steps=true',
    signal,
  );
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

async function fetchValhalla(
  origin: LatLng,
  destination: LatLng,
  signal: AbortSignal,
): Promise<WalkingRoute> {
  const request = {
    locations: [
      { lat: origin.lat, lon: origin.lng },
      { lat: destination.lat, lon: destination.lng },
    ],
    costing: 'pedestrian',
    directions_options: { units: 'kilometers' },
  };
  const data = await fetchJson<{
    trip?: {
      status: number;
      summary: { length: number; time: number };
      legs: {
        shape: string;
        maneuvers: {
          type: number;
          instruction: string;
          street_names?: string[];
          length: number;
          begin_shape_index: number;
        }[];
      }[];
    };
    error?: string;
  }>(`${VALHALLA}?json=${encodeURIComponent(JSON.stringify(request))}`, signal);
  const trip = data.trip;
  const leg = trip?.legs[0];
  if (!trip || trip.status !== 0 || !leg) throw new Error(data.error ?? 'No walking route found');
  const coordinates = decodePolyline(leg.shape, 6);
  return {
    origin,
    destination,
    coordinates,
    steps: leg.maneuvers.map((m) => ({
      instruction: m.instruction.replace(/\.$/, ''),
      maneuver: valhallaManeuverKind(m.type),
      streetName: m.street_names?.[0] ?? '',
      distanceMeters: m.length * 1000,
      location: coordinates[Math.min(m.begin_shape_index, coordinates.length - 1)]!,
    })),
    distanceMeters: trip.summary.length * 1000,
    durationSeconds: trip.summary.time,
    provider: 'OpenStreetMap · Valhalla',
  };
}

export async function fetchWalkingRoute(
  origin: LatLng,
  destination: LatLng,
  signal?: AbortSignal,
): Promise<WalkingRoute> {
  const ctrl = new AbortController();
  const onAbort = () => ctrl.abort();
  signal?.addEventListener('abort', onAbort);
  let hedge: ReturnType<typeof setTimeout> | undefined;
  try {
    return await new Promise<WalkingRoute>((resolve, reject) => {
      let failures = 0;
      let backupStarted = false;
      const startBackup = () => {
        if (backupStarted || ctrl.signal.aborted) return;
        backupStarted = true;
        fetchValhalla(origin, destination, ctrl.signal).then(resolve, fail);
      };
      // reject only once both routers have failed
      const fail = (e: unknown) => {
        failures++;
        if (!backupStarted) startBackup();
        else if (failures >= 2) reject(e);
      };
      hedge = setTimeout(startBackup, HEDGE_MS);
      fetchOsrm(origin, destination, ctrl.signal).then(resolve, fail);
    });
  } finally {
    clearTimeout(hedge);
    ctrl.abort(); // stop whichever request is still running
    signal?.removeEventListener('abort', onAbort);
  }
}
