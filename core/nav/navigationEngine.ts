import { RouteGeometry, clamp, distance } from '../route/geometry';
import type { NavRoute, RoutePoint, UserPose, Vec2 } from '../route/types';

/**
 * Navigation engine — pure logic, no rendering, no AR runtime.
 * Feed it a user pose in the route frame; it answers "where am I on the route, what's next,
 * where is the destination relative to me, have I arrived".
 */

export type Maneuver =
  | 'continue'
  | 'slight-left'
  | 'slight-right'
  | 'turn-left'
  | 'turn-right'
  | 'u-turn'
  | 'arrive'
  | 'rejoin'
  | 'to-start';

export type DestinationSide = 'ahead' | 'left' | 'right' | 'behind';

export interface Instruction {
  maneuver: Maneuver;
  text: string;
  /** Distance along the route to where the instruction applies (0 when arrived). */
  distanceMeters: number;
  /** Preview of the following maneuver, e.g. "Then turn right". */
  then?: string;
  /** For to-start / rejoin: angle from the user's heading to the route (radians, + = right). */
  bearing?: number;
}

export interface NavState {
  arrived: boolean;
  offRoute: boolean;
  offRouteMeters: number;
  segmentIndex: number;
  /** 1-based number of the waypoint currently being walked towards (destination counts as the last). */
  waypointNumber: number;
  waypointCount: number;
  nextWaypoint: RoutePoint;
  distanceToNextWaypoint: number;
  instruction: Instruction;
  progressMeters: number;
  totalMeters: number;
  /** Remaining distance along the route. */
  remainingMeters: number;
  progress: number;
  /** Straight-line distance to the destination. */
  destinationDistance: number;
  /** Angle from the user's heading to the destination, radians, positive = to the right. */
  destinationBearing: number;
  destinationSide: DestinationSide;
  /** The waypoint passed during this update, if any (drives the WAYPOINT_REACHED flash). */
  waypointReached: RoutePoint | null;
}

export interface EngineOptions {
  arrivalRadius?: number;
  /** A maneuver is announced once the user is within this route distance of it. */
  announceDistance?: number;
  offRouteThreshold?: number;
}

const DEG = Math.PI / 180;

export function classifyTurn(angle: number): Maneuver {
  const a = Math.abs(angle);
  if (a < 20 * DEG) return 'continue';
  if (a > 150 * DEG) return 'u-turn';
  if (a < 50 * DEG) return angle > 0 ? 'slight-right' : 'slight-left';
  return angle > 0 ? 'turn-right' : 'turn-left';
}

const MANEUVER_TEXT: Record<Maneuver, string> = {
  continue: 'Continue forward',
  'slight-left': 'Bear left',
  'slight-right': 'Bear right',
  'turn-left': 'Turn left',
  'turn-right': 'Turn right',
  'u-turn': 'Make a U-turn',
  arrive: 'Destination ahead',
  rejoin: 'Return to the route',
  'to-start': 'Head to the start',
};

export function maneuverText(m: Maneuver): string {
  return MANEUVER_TEXT[m];
}

/** Heading convention: yaw 0 faces -z, positive yaw rotates left. Returns forward and right unit vectors. */
export function headingVectors(heading: number): { forward: Vec2; right: Vec2 } {
  return {
    forward: { x: -Math.sin(heading), z: -Math.cos(heading) },
    right: { x: Math.cos(heading), z: -Math.sin(heading) },
  };
}

/** Signed angle (radians, positive = right) from a heading to a target point. */
export function relativeBearing(pose: UserPose, target: Vec2): number {
  const { forward, right } = headingVectors(pose.heading);
  const dx = target.x - pose.position.x;
  const dz = target.z - pose.position.z;
  return Math.atan2(dx * right.x + dz * right.z, dx * forward.x + dz * forward.z);
}

export function sideOf(bearing: number): DestinationSide {
  const a = Math.abs(bearing);
  if (a <= 25 * DEG) return 'ahead';
  if (a >= 115 * DEG) return 'behind';
  return bearing > 0 ? 'right' : 'left';
}

export class NavigationEngine {
  readonly route: NavRoute;
  readonly geometry: RouteGeometry;
  readonly options: Required<EngineOptions>;
  private segmentIndex = 0;
  private highestSegmentReached = 0;
  private arrived = false;
  /** false until the user first comes within the off-route threshold (they usually start behind the START ring) */
  private joined = false;
  private state: NavState | null = null;

  constructor(route: NavRoute, options: EngineOptions = {}) {
    this.route = route;
    this.geometry = new RouteGeometry(route);
    const total = this.geometry.total;
    // Real-world (GPS-aligned) routes are long and only accurate to a few metres, so they get
    // street-scale thresholds; demo routes are sized to the room/corridor they are placed in.
    const defaults =
      route.source === 'geo'
        ? { arrivalRadius: 12, announceDistance: 20, offRouteThreshold: 15 } // 12 m: phone GPS is ±5–10 m
        : {
            arrivalRadius: clamp(total * 0.06, 0.4, 1.5),
            announceDistance: clamp(total * 0.25, 1, 8),
            offRouteThreshold: clamp(total * 0.15, 1.2, 4),
          };
    this.options = { ...defaults, ...options };
  }

  reset(): void {
    this.segmentIndex = 0;
    this.highestSegmentReached = 0;
    this.arrived = false;
    this.joined = false;
    this.state = null;
  }

  update(pose: UserPose): NavState {
    const g = this.geometry;
    const points = this.route.points;
    const destination = points[points.length - 1]!.position;

    // Search only near the current segment so a route that doubles back can't make progress jump.
    const proj = g.project(pose.position, this.segmentIndex - 1, this.segmentIndex + 2);
    this.segmentIndex = proj.segmentIndex;

    let waypointReached: RoutePoint | null = null;
    if (this.segmentIndex > this.highestSegmentReached) {
      waypointReached = points[this.segmentIndex] ?? null;
      this.highestSegmentReached = this.segmentIndex;
    }

    const remaining = Math.max(0, g.total - proj.along);
    const destinationDistance = distance(pose.position, destination);
    if (
      !this.arrived &&
      (destinationDistance <= this.options.arrivalRadius ||
        (remaining <= this.options.arrivalRadius && proj.offset <= this.options.offRouteThreshold))
    ) {
      this.arrived = true;
      waypointReached = points[points.length - 1]!;
    }

    if (proj.offset <= this.options.offRouteThreshold) this.joined = true;
    const offRoute = this.joined && !this.arrived && proj.offset > this.options.offRouteThreshold;
    const nextIndex = this.arrived ? points.length - 1 : this.segmentIndex + 1;
    const bearing = relativeBearing(pose, destination);

    this.state = {
      arrived: this.arrived,
      offRoute,
      offRouteMeters: proj.offset,
      segmentIndex: this.segmentIndex,
      waypointNumber: nextIndex,
      waypointCount: points.length - 1,
      nextWaypoint: points[nextIndex]!,
      distanceToNextWaypoint: Math.max(0, g.cumulative[nextIndex]! - proj.along),
      instruction: this.buildInstruction(
        proj.along,
        offRoute,
        proj.offset,
        relativeBearing(pose, proj.point),
      ),
      progressMeters: proj.along,
      totalMeters: g.total,
      remainingMeters: this.arrived ? 0 : remaining,
      progress: this.arrived ? 1 : g.total > 0 ? proj.along / g.total : 1,
      destinationDistance,
      destinationBearing: bearing,
      destinationSide: sideOf(bearing),
      waypointReached,
    };
    return this.state;
  }

  private buildInstruction(
    along: number,
    offRoute: boolean,
    offset: number,
    routeBearing: number,
  ): Instruction {
    if (this.arrived) return { maneuver: 'arrive', text: 'Destination reached', distanceMeters: 0 };
    if (offRoute) {
      return {
        maneuver: 'rejoin',
        text: maneuverText('rejoin'),
        distanceMeters: offset,
        bearing: routeBearing,
      };
    }
    if (!this.joined) {
      return {
        maneuver: 'to-start',
        text: maneuverText('to-start'),
        distanceMeters: offset,
        bearing: routeBearing,
      };
    }

    const g = this.geometry;
    const last = g.points.length - 1;
    // Skip straight-through vertices so "Continue" isn't announced at every collinear point.
    let k = this.segmentIndex + 1;
    let maneuver: Maneuver = 'arrive';
    while (k < last) {
      maneuver = classifyTurn(g.turnAngleAt(k));
      if (maneuver !== 'continue') break;
      k++;
    }
    if (k >= last) maneuver = 'arrive';
    const distanceMeters = Math.max(0, g.cumulative[k]! - along);

    if (distanceMeters > this.options.announceDistance) {
      return {
        maneuver: 'continue',
        text: maneuverText('continue'),
        distanceMeters,
        then:
          maneuver === 'arrive'
            ? 'Then destination ahead'
            : `Then ${maneuverText(maneuver).toLowerCase()}`,
      };
    }
    return { maneuver, text: maneuverText(maneuver), distanceMeters };
  }

  // Convenience accessors over the latest state (the renderer/UI can also read the full NavState).
  getState(): NavState | null {
    return this.state;
  }
  getCurrentWaypoint(): RoutePoint | null {
    return this.state?.nextWaypoint ?? null;
  }
  getNextInstruction(): Instruction | null {
    return this.state?.instruction ?? null;
  }
  getDistanceToDestination(): number | null {
    return this.state?.remainingMeters ?? null;
  }
  getDestinationDirection(): { bearing: number; side: DestinationSide } | null {
    return this.state
      ? { bearing: this.state.destinationBearing, side: this.state.destinationSide }
      : null;
  }
  getRouteProgress(): number {
    return this.state?.progress ?? 0;
  }
  isDestinationReached(): boolean {
    return this.arrived;
  }
}
