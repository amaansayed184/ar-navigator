import { create } from 'zustand';

interface SavedStoreState {
  savedPlaceIds: Record<string, boolean>;

  // Toggles the optimistic state
  toggleSaved: (placeId: string, isSaved: boolean) => void;

  // Bulk sync from backend (called when loading saved places)
  syncSavedPlaces: (places: { id: string }[]) => void;

  // Check if saved
  isSaved: (placeId: string) => boolean;
}

export const useSavedStore = create<SavedStoreState>((set, get) => ({
  savedPlaceIds: {},

  toggleSaved: (placeId, isSaved) => {
    set((state) => ({
      savedPlaceIds: {
        ...state.savedPlaceIds,
        [placeId]: isSaved,
      },
    }));
  },

  syncSavedPlaces: (places) => {
    set((state) => {
      const next = { ...state.savedPlaceIds };
      places.forEach((p) => {
        next[p.id] = true;
      });
      return { savedPlaceIds: next };
    });
  },

  isSaved: (placeId) => {
    return !!get().savedPlaceIds[placeId];
  },
}));
