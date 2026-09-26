import { create } from 'zustand';

import type { RoutePlacement } from '@/core/geo/geoAlign';
import type { RouteGeometry } from '@/core/route/geometry';

export type Vec3 = [number, number, number];
export type TrackingQuality = 'unavailable' | 'limited' | 'normal';

/** Google ARCore Geospatial (camera matched against Street View) status. */
export interface GeoState {
  status: 'off' | 'unavailable' | 'locating' | 'good';
  /** metres (95%), rounded */
  accuracy: number | null;
  /** degrees (95%), rounded */
  yawAccuracy: number | null;
  error: string | null;
}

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
  /** true once the ground height comes from Google terrain data — only then is the ground path drawn */
  groundTrusted: boolean;
  geo: GeoState;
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
  groundTrusted: false,
  geo: { status: 'off', accuracy: null, yawAccuracy: null, error: null },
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

/** The subset of ViroARSceneNavigator's Geospatial API we use (set by the AR view's ref). */
export interface GeoApi {
  getGeospatialSetupStatus: () => Promise<{
    geospatialSupported: boolean;
    apiKeyConfigured: boolean;
    error?: string;
  }>;
  setGeospatialModeEnabled: (enabled: boolean) => void;
  getCameraGeospatialPose: () => Promise<{
    success: boolean;
    error?: string;
    pose?: {
      latitude: number;
      longitude: number;
      heading: number;
      quaternion: [number, number, number, number];
      horizontalAccuracy: number;
      headingAccuracy: number;
      orientationYawAccuracy: number;
    };
  }>;
  createTerrainAnchor: (
    latitude: number,
    longitude: number,
    altitudeAboveTerrain: number,
  ) => Promise<{
    success: boolean;
    error?: string;
    anchor?: { anchorId: string; position: [number, number, number] };
  }>;
  removeGeospatialAnchor: (anchorId: string) => void;
}

export const arSession: { navigator: GeoApi | null } = { navigator: null };

/** Counters for the on-screen AR diagnostics line (what the AR library actually delivers). */
export const arDiag = {
  camEvents: 0,
  camPollOk: 0,
  camPollErr: '',
  trackEvents: 0,
  lastTrackState: -1,
  hitEvents: 0,
  probeOk: 0,
  probeErr: '',
  geoErr: '',
};
