import type { NavRoute, RoutePoint } from './types';

/**
 * Controlled demo route — NOT real routing data.
 *
 *   START
 *     │ 5 m
 *     └──── 4 m ───┐            (turn right, then left, then right)
 *                  │ 4 m
 *                  └── 3 m ──► MAIN ENTRANCE
 */
const MAIN_ENTRANCE_POINTS: RoutePoint[] = [
  { id: 'start', position: { x: 0, z: 0 } },
  { id: 'waypoint-1', position: { x: 0, z: -5 } },
  { id: 'waypoint-2', position: { x: 4, z: -5 } },
  { id: 'waypoint-3', position: { x: 4, z: -9 } },
  { id: 'destination', position: { x: 7, z: -9 } },
];

function scaled(points: RoutePoint[], factor: number): RoutePoint[] {
  return points.map((p) => ({
    ...p,
    position: { x: p.position.x * factor, z: p.position.z * factor },
  }));
}

export interface DemoRouteOption {
  key: string;
  label: string;
  hint: string;
  route: NavRoute;
}

export const DEMO_ROUTES: DemoRouteOption[] = [
  {
    key: 'full',
    label: 'Main Entrance — full size (16 m)',
    hint: 'Outdoors / corridor. Needs ~8 × 10 m of free space.',
    route: {
      id: 'demo-main-entrance',
      destination: { id: 'main-entrance', name: 'Main Entrance', subtitle: 'Demo destination' },
      points: MAIN_ENTRANCE_POINTS,
      source: 'demo',
    },
  },
  {
    key: 'room',
    label: 'Main Entrance — room scale (6.4 m)',
    hint: 'Same shape scaled to 40% so it fits indoors (~3 × 4 m).',
    route: {
      id: 'demo-main-entrance-room',
      destination: {
        id: 'main-entrance',
        name: 'Main Entrance',
        subtitle: 'Demo destination (room scale)',
      },
      points: scaled(MAIN_ENTRANCE_POINTS, 0.4),
      source: 'demo',
    },
  },
];
