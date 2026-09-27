import { create } from 'zustand';

export interface Fix {
  lat: number;
  lng: number;
  /** metres (68% confidence) */
  accuracy: number;
  time: number;
  /** m/s from the GPS chip, null if unknown */
  speed: number | null;
  /** direction of travel from the GPS chip, degrees clockwise from north, null if unknown */
  course: number | null;
}

export type LocationPermission = 'unknown' | 'granted' | 'denied';

interface LocationState {
  permission: LocationPermission;
  fix: Fix | null;
  /** compass heading of the phone's top edge, degrees clockwise from true north (null if unavailable) */
  heading: number | null;
  headingAccuracy: number | null;
  /** magnetic declination (true − magnetic heading, degrees; 0 until known) */
  declination: number;
  error: string | null;
  set: (patch: Partial<Omit<LocationState, 'set'>>) => void;
}

/** Live GPS + compass, written by `useLocationTracking` (single watcher for the whole app). */
export const useLocationStore = create<LocationState>((set) => ({
  permission: 'unknown',
  fix: null,
  heading: null,
  headingAccuracy: null,
  declination: 0,
  error: null,
  set: (patch) => set(patch),
}));
