import { create } from 'zustand';

export interface MapBbox {
  west: number;
  south: number;
  east: number;
  north: number;
}

export interface MapRegion {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

interface MapStoreState {
  region: MapRegion | null;
  bbox: MapBbox | null;

  // Sets the current map viewport and derives its bbox in one step — shared
  // between Explore's map and (later) Itinerary's manual-create stop picker,
  // so panning the map once doesn't need to be redone per screen.
  setRegion: (region: MapRegion) => void;
}

function regionToBbox(region: MapRegion): MapBbox {
  return {
    west: region.longitude - region.longitudeDelta / 2,
    east: region.longitude + region.longitudeDelta / 2,
    south: region.latitude - region.latitudeDelta / 2,
    north: region.latitude + region.latitudeDelta / 2,
  };
}

export const useMapStore = create<MapStoreState>((set) => ({
  region: null,
  bbox: null,

  setRegion: (region) => set({ region, bbox: regionToBbox(region) }),
}));
