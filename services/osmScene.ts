import { toLocal } from '@/core/route/geo';
import type { LatLng, Vec2 } from '@/core/route/types';

/**
 * Surroundings for the 3D navigator (V1) from OpenStreetMap via the Overpass API — building
 * footprints (extruded to their tagged height) and streets. No Google, no API key.
 */
// Public Overpass servers are often overloaded (504) — try a few, each with its own timeout.
const OVERPASS_ENDPOINTS = [
  'https://lz4.overpass-api.de/api/interpreter',
  'https://z.overpass-api.de/api/interpreter',
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];
const ENDPOINT_TIMEOUT_MS = 15000;

export interface OsmBuilding {
  footprint: Vec2[]; // route-frame metres, open ring (no repeated last point)
  height: number;
}

export type RoadKind = 'major' | 'minor' | 'path';

export interface OsmRoad {
  points: Vec2[];
  width: number;
  kind: RoadKind;
}

export interface OsmScene {
  buildings: OsmBuilding[];
  roads: OsmRoad[];
}

interface OverpassWay {
  type: string;
  tags?: Record<string, string>;
  geometry?: { lat: number; lon: number }[];
}

const ROAD: Record<string, { width: number; kind: RoadKind }> = {
  trunk: { width: 14, kind: 'major' },
  primary: { width: 13, kind: 'major' },
  secondary: { width: 11, kind: 'major' },
  tertiary: { width: 9, kind: 'major' },
  residential: { width: 7, kind: 'minor' },
  unclassified: { width: 7, kind: 'minor' },
  living_street: { width: 6, kind: 'minor' },
  service: { width: 5, kind: 'minor' },
  pedestrian: { width: 6, kind: 'path' },
  footway: { width: 2.5, kind: 'path' },
  path: { width: 2, kind: 'path' },
  steps: { width: 2.5, kind: 'path' },
  cycleway: { width: 2.5, kind: 'path' },
};

export function buildingHeight(tags: Record<string, string>): number {
  const h = parseFloat(tags.height ?? '');
  if (Number.isFinite(h) && h > 0) return Math.min(h, 250);
  const levels = parseFloat(tags['building:levels'] ?? '');
  if (Number.isFinite(levels) && levels > 0) return Math.min(levels * 3.2 + 1, 250);
  return 10; // typical 3-storey fallback
}

/** Pure: Overpass JSON → route-frame geometry around `origin`. */
export function parseOverpass(json: { elements?: OverpassWay[] }, origin: LatLng): OsmScene {
  const buildings: OsmBuilding[] = [];
  const roads: OsmRoad[] = [];
  for (const el of json.elements ?? []) {
    if (el.type !== 'way' || !el.geometry || el.geometry.length < 2) continue;
    const pts = el.geometry.map((g) => toLocal({ lat: g.lat, lng: g.lon }, origin));
    const tags = el.tags ?? {};
    if (tags.building && pts.length >= 4) {
      const first = pts[0]!;
      const last = pts[pts.length - 1]!;
      const ring = first.x === last.x && first.z === last.z ? pts.slice(0, -1) : pts;
      if (ring.length >= 3) buildings.push({ footprint: ring, height: buildingHeight(tags) });
    } else if (tags.highway && ROAD[tags.highway]) {
      roads.push({ points: pts, ...ROAD[tags.highway]! });
    }
  }
  return { buildings, roads };
}

/** Bounding box around the route with a margin, capped so long routes don't download a whole city. */
export function sceneBounds(points: LatLng[], marginM = 150, maxSpanM = 2500) {
  let minLat = Infinity,
    maxLat = -Infinity,
    minLng = Infinity,
    maxLng = -Infinity;
  for (const p of points) {
    minLat = Math.min(minLat, p.lat);
    maxLat = Math.max(maxLat, p.lat);
    minLng = Math.min(minLng, p.lng);
    maxLng = Math.max(maxLng, p.lng);
  }
  const mLat = marginM / 111_320;
  const mLng = marginM / (111_320 * Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180));
  const capLat = maxSpanM / 111_320;
  const capLng = capLat / Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180);
  // keep the area around the start if the route is longer than the cap
  const start = points[0]!;
  const south = Math.max(minLat - mLat, start.lat - capLat / 2);
  const north = Math.min(maxLat + mLat, start.lat + capLat / 2);
  const west = Math.max(minLng - mLng, start.lng - capLng / 2);
  const east = Math.min(maxLng + mLng, start.lng + capLng / 2);
  return { south, west, north, east };
}

export async function fetchOsmScene(
  routePoints: LatLng[],
  origin: LatLng,
  signal?: AbortSignal,
): Promise<OsmScene> {
  const b = sceneBounds(routePoints);
  const bbox = `${b.south},${b.west},${b.north},${b.east}`;
  const query = `[out:json][timeout:25];(way["building"](${bbox});way["highway"](${bbox}););out geom tags;`;
  const body = `data=${encodeURIComponent(query)}`;
  const headers: Record<string, string> = {
    'Content-Type': 'application/x-www-form-urlencoded',
    Accept: 'application/json',
    // overpass-api.de rejects anonymous clients; browsers send their own User-Agent
    ...(typeof navigator !== 'undefined' && navigator.product === 'ReactNative'
      ? { 'User-Agent': 'IPD27-ARNavigator/0.1 (prototype)' }
      : {}),
  };

  let lastError: unknown = null;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    if (signal?.aborted) break;
    const controller = new AbortController();
    const onAbort = () => controller.abort();
    signal?.addEventListener('abort', onAbort);
    const timer = setTimeout(() => controller.abort(), ENDPOINT_TIMEOUT_MS);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers,
        body,
      });
      if (!res.ok) throw new Error(`Map data service error (${res.status})`);
      return parseOverpass(await res.json(), origin);
    } catch (e) {
      lastError = e;
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Map data unavailable');
}
