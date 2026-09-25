import { create } from 'zustand';

import type { LatLng } from '@/core/route/types';
import type { Place } from '@/types/navigation';

interface NavState {
  destination: Place | null;
  /** where the route was requested from — frozen when the destination is chosen so GPS jitter doesn't re-route */
  origin: LatLng | null;
  /** when the destination was picked (ms) — used to stop waiting for a precise GPS fix */
  chosenAt: number;
  setDestination: (place: Place | null) => void;
  setOrigin: (origin: LatLng | null) => void;
}

export const useNavStore = create<NavState>((set) => ({
  destination: null,
  origin: null,
  chosenAt: 0,
  setDestination: (destination) => set({ destination, origin: null, chosenAt: Date.now() }),
  setOrigin: (origin) => set({ origin }),
}));
