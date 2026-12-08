import { create } from 'zustand';
import type { Place } from '@/types/api';

// Carries a single picked place back across a router.back() boundary — used
// by Search's selectMode (?selectMode=true), so flows that need to pick a
// place (e.g. Itinerary's manual-create stop picker) can reuse the Search
// screen instead of building a separate picker UI. There's no built-in way
// to pass a return value through expo-router's push/back, so a small shared
// store fills that gap.
interface PlacePickerState {
  pickedPlace: Place | null;
  pickPlace: (place: Place) => void;
  clearPickedPlace: () => void;
}

export const usePlacePickerStore = create<PlacePickerState>((set) => ({
  pickedPlace: null,
  pickPlace: (place) => set({ pickedPlace: place }),
  clearPickedPlace: () => set({ pickedPlace: null }),
}));
