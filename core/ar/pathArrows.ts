import type { RouteGeometry } from '../route/geometry';

export const ARROW_SPACING = 2.5; // metres between ground arrows
export const ARROW_COUNT = 10; // → the next ~25 m (further ones are tiny and less trustworthy)
/** floats per arrow in the packed array: x, z, dirX, dirZ (route frame) */
export const ARROW_STRIDE = 4;

/**
 * Ground arrows ahead of the user at FIXED route distances (multiples of ARROW_SPACING), so they
 * stay put on the street as you walk and the ones you pass disappear. Packed as
 * [x, z, dirX, dirZ, …] for cheap transfer to the UI thread. Direction is the local path tangent
 * (±0.8 m) so arrows near a corner already lean into the turn.
 */
export function arrowsAhead(
  g: RouteGeometry,
  progress: number,
  count = ARROW_COUNT,
  spacing = ARROW_SPACING,
): number[] {
  const out: number[] = [];
  let slot = Math.floor((progress + 1.5) / spacing) + 1; // first arrow ≥ 1.5 m ahead
  for (let k = 0; k < count; k++, slot++) {
    const d = slot * spacing;
    if (d > g.total - 1) break;
    const p = g.pointAt(d);
    const a = g.pointAt(Math.max(0, d - 0.8));
    const b = g.pointAt(Math.min(g.total, d + 0.8));
    const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    out.push(p.x, p.z, (b.x - a.x) / len, (b.z - a.z) / len);
  }
  return out;
}

export interface NextTurn {
  x: number;
  z: number;
  /** signed turn angle (radians): positive = right */
  angle: number;
  /** route distance from the user to the turn */
  distance: number;
}

/** The next real turn (≥ 25°) ahead of `progress`, or null. */
export function nextTurn(g: RouteGeometry, progress: number): NextTurn | null {
  for (let i = 1; i < g.points.length - 1; i++) {
    const at = g.cumulative[i]!;
    if (at <= progress + 0.5) continue;
    const angle = g.turnAngleAt(i);
    if (Math.abs(angle) < (25 * Math.PI) / 180) continue;
    const p = g.points[i]!;
    return { x: p.x, z: p.z, angle, distance: at - progress };
  }
  return null;
}
