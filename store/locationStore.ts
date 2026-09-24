import { create } from 'zustand';

export interface Fix {
  lat: number;
  lng: number;
  /** metres (68% confidence) */
  accuracy: number;
  time: number;
}

export type LocationPermission = 'unknown' | 'granted' | 'denied';

interface LocationState {
  permission: LocationPermission;
  fix: Fix | null;
  /** compass heading of the phone's top edge, degrees clockwise from true north (null if unavailable) */
  heading: number | null;
  headingAccuracy: number | null;
  error: string | null;
  set: (patch: Partial<Omit<LocationState, 'set'>>) => void;
}

/** Live GPS + compass, written by `useLocationTracking` (single watcher for the whole app). */
export const useLocationStore = create<LocationState>((set) => ({
  permission: 'unknown',
  fix: null,
  heading: null,
  headingAccuracy: null,
  error: null,
  set: (patch) => set(patch),
}));
