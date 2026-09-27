import type { Destination, LatLng, NavRoute, RoutePoint, Vec2 } from './types';

export type { LatLng };

/**
 * Geo adapter — bridge from real-world data (lat/lng, Google/OSRM polylines) to the route frame.
 * IPD-27 stores places as WGS84 lat/lng and routes as Google encoded polylines (`route_cache.polyline`).
 */

/** Decodes a Google encoded polyline (precision 5) — same format as `route_cache.polyline`. */
export function decodePolyline(encoded: string, precision = 5): LatLng[] {
  const factor = 10 ** precision;
  const points: LatLng[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;
  while (index < encoded.length) {
    for (const axis of ['lat', 'lng'] as const) {
      let result = 0;
      let shift = 0;
      let byte: number;
      do {
        byte = encoded.charCodeAt(index++) - 63;
        result |= (byte & 0x1f) << shift;
        shift += 5;
      } while (byte >= 0x20);
      const delta = result & 1 ? ~(result >> 1) : result >> 1;
      if (axis === 'lat') lat += delta;
      else lng += delta;
    }
    points.push({ lat: lat / factor, lng: lng / factor });
  }
  return points;
}

const EARTH_RADIUS_M = 6_378_137;
const RAD = Math.PI / 180;

/**
 * Equirectangular projection to a local East-North plane around `origin`, mapped to the route frame
 * as x = east, z = -north. Accurate to centimetres over the few hundred metres of a walking route.
 */
export function toLocal(point: LatLng, origin: LatLng): Vec2 {
  const east = (point.lng - origin.lng) * RAD * EARTH_RADIUS_M * Math.cos(origin.lat * RAD);
  const north = (point.lat - origin.lat) * RAD * EARTH_RADIUS_M;
  return { x: east, z: -north };
}

/** Inverse of `toLocal`. */
export function fromLocal(p: Vec2, origin: LatLng): LatLng {
  return {
    lat: origin.lat + -p.z / EARTH_RADIUS_M / RAD,
    lng: origin.lng + p.x / (EARTH_RADIUS_M * Math.cos(origin.lat * RAD)) / RAD,
  };
}

export function distanceMeters(a: LatLng, b: LatLng): number {
  const d = toLocal(b, a);
  return Math.hypot(d.x, d.z);
}

/** Douglas–Peucker: removes wiggle so curved roads collapse into a few clear turns. */
export function simplify(points: Vec2[], tolerance: number): Vec2[] {
  if (points.length <= 2) return points.slice();
  const keep = new Array<boolean>(points.length).fill(false);
  keep[0] = keep[points.length - 1] = true;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const pa = points[a]!;
    const pb = points[b]!;
    let maxD = 0;
    let idx = -1;
    for (let i = a + 1; i < b; i++) {
      const d = pointSegmentDistance(points[i]!, pa, pb);
      if (d > maxD) {
        maxD = d;
        idx = i;
      }
    }
    if (idx >= 0 && maxD > tolerance) {
      keep[idx] = true;
      stack.push([a, idx], [idx, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

function pointSegmentDistance(p: Vec2, a: Vec2, b: Vec2): number {
  const abx = b.x - a.x;
  const abz = b.z - a.z;
  const lenSq = abx * abx + abz * abz;
  const t = lenSq ? Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.z - a.z) * abz) / lenSq)) : 0;
  return Math.hypot(p.x - (a.x + abx * t), p.z - (a.z + abz * t));
}

/**
 * Builds a north-aligned NavRoute from lat/lng points (e.g. a decoded polyline or a routing response).
 * If the true destination is off the routed path (e.g. inside a building), a final leg is appended.
 */
export function routeFromLatLngs(
  destination: Destination,
  latlngs: LatLng[],
  opts: { startLatLng?: LatLng; destinationLatLng?: LatLng; simplifyTolerance?: number } = {},
): NavRoute {
  const coords = [...latlngs];
  // start the path at the user's feet, not at the nearest road point the router snapped to
  if (opts.startLatLng && coords[0] && distanceMeters(opts.startLatLng, coords[0]) > 3)
    coords.unshift(opts.startLatLng);
  if (opts.destinationLatLng) {
    const end = coords[coords.length - 1];
    if (!end || distanceMeters(end, opts.destinationLatLng) > 3)
      coords.push(opts.destinationLatLng);
  }
  if (coords.length < 2) throw new Error('A route needs at least two coordinates');
  const origin = coords[0]!;
  const local = simplify(
    coords.map((ll) => toLocal(ll, origin)),
    opts.simplifyTolerance ?? 1.5,
  ).filter(
    (p, i, arr) =>
      i === 0 ||
      i === arr.length - 1 ||
      Math.hypot(p.x - arr[i - 1]!.x, p.z - arr[i - 1]!.z) >= 0.5,
  );
  const points: RoutePoint[] = local.map((position, i) => ({
    id: i === 0 ? 'start' : i === local.length - 1 ? 'destination' : `waypoint-${i}`,
    position,
  }));
  return {
    id: `geo-${destination.id}`,
    destination,
    points,
    source: 'geo',
    geoOrigin: origin,
    destinationLatLng: opts.destinationLatLng ?? coords[coords.length - 1],
  };
}
