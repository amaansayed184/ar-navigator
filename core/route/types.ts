/**
 * Route data model — independent of any renderer or AR runtime.
 *
 * Coordinates are metres in a local "route frame":
 *   +x = right, -z = forward (the direction the user faces when the route is placed), y = up.
 * Real-world routes (lat/lng from IPD-27) are converted into this frame by `geo.ts`.
 */

export interface LatLng {
  lat: number;
  lng: number;
}

export interface Vec2 {
  x: number;
  z: number;
}

export interface RoutePoint {
  id: string;
  position: Vec2;
  /** Optional human label for a waypoint (e.g. "Fountain"). Instructions are derived from geometry. */
  label?: string;
}

/** Mirrors the subset of IPD-27's `Place` that AR needs (id + name; lat/lng live in the geo adapter). */
export interface Destination {
  id: string;
  name: string;
  subtitle?: string;
}

export interface NavRoute {
  id: string;
  destination: Destination;
  /** points[0] = start, points[last] = destination. At least 2 points. */
  points: RoutePoint[];
  /** Where the route came from — shown in the UI so demo data is never mistaken for real routing. */
  source: 'demo' | 'geo';
  /**
   * Geo routes only: the WGS84 position of the route-frame origin (points[0]). The frame is
   * north-aligned (x = east, -z = north), so AR placement needs GPS + a compass heading.
   */
  geoOrigin?: LatLng;
  /** Geo routes only: the real destination coordinate. */
  destinationLatLng?: LatLng;
}

export interface UserPose {
  /** Position in the route frame (metres). */
  position: Vec2;
  /** Yaw in radians. 0 = facing -z (route forward); positive = rotated left (counter-clockwise from above). */
  heading: number;
}
