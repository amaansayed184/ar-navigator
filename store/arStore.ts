import { create } from 'zustand';

import type { RoutePlacement } from '@/core/geo/geoAlign';
import type { RouteGeometry } from '@/core/route/geometry';

export type Vec3 = [number, number, number];
export type TrackingQuality = 'unavailable' | 'limited' | 'normal';

/** What the AR scene draws — written by the AR screen, read by the Viro scene (separate render tree). */
export interface ArRenderData {
  geometry: RouteGeometry;
  progress: number;
  nextVertex: number;
  arrived: boolean;
  destName: string;
  destDistance: string;
}

interface ArState {
  tracking: TrackingQuality;
  /** latest detected ground point at the screen centre (reticle), AR world coordinates */
  ground: Vec3 | null;
  /** phone height above the ground, measured by ground hit tests (default: chest height) */
  eyeHeight: number;
  /** route-frame → AR-world transform (null until the user taps "Start navigation") */
  placement: RoutePlacement | null;
  floorY: number;
  render: ArRenderData | null;
  set: (patch: Partial<Omit<ArState, 'set'>>) => void;
}

export const useArStore = create<ArState>((set) => ({
  tracking: 'unavailable',
  ground: null,
  eyeHeight: 1.4,
  placement: null,
  floorY: -1.4,
  render: null,
  set: (patch) => set(patch),
}));

/**
 * Latest AR camera pose, polled from the Viro scene at 10 Hz; kept outside React state on
 * purpose — readers poll it.
 */
export const arCamera = {
  position: [0, 0, 0] as Vec3,
  forward: [0, 0, -1] as Vec3,
  up: [0, 1, 0] as Vec3,
  updatedAt: 0,
};
