import { create } from 'zustand';

import type { LatLng } from '@/core/route/types';
import type { Place } from '@/types/navigation';

interface NavState {
  destination: Place | null;
  /** where the route was requested from — frozen when the destination is chosen so GPS jitter doesn't re-route */
  origin: LatLng | null;
  setDestination: (place: Place | null) => void;
  setOrigin: (origin: LatLng | null) => void;
}

export const useNavStore = create<NavState>((set) => ({
  destination: null,
  origin: null,
  setDestination: (destination) => set({ destination, origin: null }),
  setOrigin: (origin) => set({ origin }),
}));
