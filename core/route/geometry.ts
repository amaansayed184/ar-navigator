import type { NavRoute, Vec2 } from './types';

export interface Projection {
  segmentIndex: number;
  /** 0..1 along the segment */
  t: number;
  point: Vec2;
  /** Distance travelled along the route to the projected point. */
  along: number;
  /** Lateral distance from the query point to the route. */
  offset: number;
}

/** Polyline measurements shared by the navigation engine and the renderer. */
export class RouteGeometry {
  readonly points: Vec2[];
  readonly segmentLengths: number[];
  /** cumulative[i] = route distance from start to points[i] */
  readonly cumulative: number[];
  readonly total: number;

  constructor(route: NavRoute) {
    if (route.points.length < 2) throw new Error('Route needs at least two points');
    this.points = route.points.map((p) => p.position);
    this.segmentLengths = [];
    this.cumulative = [0];
    for (let i = 0; i < this.points.length - 1; i++) {
      const len = distance(this.points[i]!, this.points[i + 1]!);
      this.segmentLengths.push(len);
      this.cumulative.push(this.cumulative[i]! + len);
    }
    this.total = this.cumulative[this.cumulative.length - 1]!;
  }

  get segmentCount(): number {
    return this.segmentLengths.length;
  }

  segmentDirection(i: number): Vec2 {
    const a = this.points[i]!;
    const b = this.points[i + 1]!;
    const len = this.segmentLengths[i]! || 1;
    return { x: (b.x - a.x) / len, z: (b.z - a.z) / len };
  }

  segmentAt(along: number): number {
    const s = clamp(along, 0, this.total);
    for (let i = 0; i < this.segmentCount; i++) {
      if (s <= this.cumulative[i + 1]!) return i;
    }
    return this.segmentCount - 1;
  }

  pointAt(along: number): Vec2 {
    const i = this.segmentAt(along);
    const t = (clamp(along, 0, this.total) - this.cumulative[i]!) / (this.segmentLengths[i]! || 1);
    const a = this.points[i]!;
    const b = this.points[i + 1]!;
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
  }

  directionAt(along: number): Vec2 {
    return this.segmentDirection(this.segmentAt(along));
  }

  /**
   * Signed turn angle at interior vertex i (radians). Positive = right turn, negative = left turn.
   * (Route frame: +x right, -z forward, so cross(d1, d2) > 0 means turning clockwise seen from above.)
   */
  turnAngleAt(i: number): number {
    if (i <= 0 || i >= this.points.length - 1) return 0;
    const d1 = this.segmentDirection(i - 1);
    const d2 = this.segmentDirection(i);
    return Math.atan2(d1.x * d2.z - d1.z * d2.x, d1.x * d2.x + d1.z * d2.z);
  }

  projectOnSegment(p: Vec2, i: number): Projection {
    const a = this.points[i]!;
    const b = this.points[i + 1]!;
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const lenSq = abx * abx + abz * abz || 1;
    const t = clamp(((p.x - a.x) * abx + (p.z - a.z) * abz) / lenSq, 0, 1);
    const point = { x: a.x + abx * t, z: a.z + abz * t };
    return {
      segmentIndex: i,
      t,
      point,
      along: this.cumulative[i]! + t * this.segmentLengths[i]!,
      offset: distance(p, point),
    };
  }

  /** Closest projection among segments [from, to]; ties go to the later segment so corners advance. */
  project(p: Vec2, from = 0, to = this.segmentCount - 1): Projection {
    let best: Projection | null = null;
    for (let i = Math.max(0, from); i <= Math.min(this.segmentCount - 1, to); i++) {
      const candidate = this.projectOnSegment(p, i);
      if (!best || candidate.offset <= best.offset + 1e-6) best = candidate;
    }
    return best!;
  }
}

export function distance(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}
