import type { Vec2 } from '../route/types';

export interface StepAnchor {
  /** step maneuver position in the route frame */
  local: Vec2;
  streetName: string;
  maneuver: string;
}

/**
 * The navigation engine derives turns from route geometry; the router's steps know street names.
 * Returns the street entered at the maneuver nearest to `point` (within `radius` metres), if any.
 */
export function streetAt(point: Vec2, anchors: StepAnchor[], radius = 25): string | null {
  let best: StepAnchor | null = null;
  let bestD = radius;
  for (const a of anchors) {
    if (a.maneuver === 'depart' || a.maneuver === 'arrive' || !a.streetName) continue;
    const d = Math.hypot(a.local.x - point.x, a.local.z - point.z);
    if (d <= bestD) {
      bestD = d;
      best = a;
    }
  }
  return best?.streetName ?? null;
}
