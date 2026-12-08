import { create } from 'zustand';

import type { LatLng } from '@/core/route/types';
import type { Place } from '@/types/navigation';

interface NavState {
  destination: Place | null;
  /** where the route was requested from — frozen when the destination is chosen so GPS jitter doesn't re-route */
  origin: LatLng | null;
  /** when the destination was picked (ms) — used to stop waiting for a precise GPS fix */
  chosenAt: number;
  /** remaining stops after `destination` (itinerary trips); navigated one leg at a time */
  queue: Place[];
  setDestination: (place: Place | null) => void;
  /** start a multi-stop trip: the first stop becomes the destination, the rest wait in `queue` */
  setTrip: (stops: Place[]) => void;
  /** on arrival: move to the next stop; returns false when the trip is over */
  nextStop: () => boolean;
  setOrigin: (origin: LatLng | null) => void;
}

export const useNavStore = create<NavState>((set, get) => ({
  destination: null,
  origin: null,
  chosenAt: 0,
  queue: [],
  setDestination: (destination) =>
    set({ destination, origin: null, chosenAt: Date.now(), queue: [] }),
  setTrip: (stops) =>
    set({
      destination: stops[0] ?? null,
      queue: stops.slice(1),
      origin: null,
      chosenAt: Date.now(),
    }),
  nextStop: () => {
    const [next, ...rest] = get().queue;
    if (!next) return false;
    set({ destination: next, queue: rest, origin: null, chosenAt: Date.now() });
    return true;
  },
  setOrigin: (origin) => set({ origin }),
}));
