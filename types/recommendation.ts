import { Place } from './api';

export interface ItineraryStop {
  place: Place;
  whyRecommended: string[];
  arrivalTime: string;
  departureTime: string;
  durationMinutes: number;
}

export interface ItineraryTransportLeg {
  fromIndex: any;
  toIndex: any;
  strategy?: any | null;
}

export interface ItineraryCosts {
  transportCost: number;
  entryFees: number;
  foodEstimate: number;
  totalCost: number;
}

export interface ItineraryEngineResponse {
  id?: string;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  startLocation: Record<string, any>;
  endLocation: Record<string, any>;
  stops: ItineraryStop[];
  transport: ItineraryTransportLeg[];
  costs: ItineraryCosts;
}

export interface AiPlanRequest {
  query: string;
  location: Record<string, any>;
  clientLocalTime?: string;
}

export interface AiRecommendRequest {
  query: string;
  location: Record<string, any>;
  page?: number;
  limit?: number;
}

export interface AiRefineRequest {
  query: string;
  location: Record<string, any>;
  clientLocalTime?: string;
}

export interface AiPlanResponse {
  itinerary?: any | null;
  summary: string;
}

export interface AiRecommendResponse {
  recommendations: any[];
  summary: string;
}

export type ItineraryPace = 'relaxed' | 'medium' | 'fast';

export interface CreateItineraryRequest {
  title: string;
  description?: string;
  duration_minutes: number;
  estimated_budget?: number;
  start_date?: string;
  pace?: ItineraryPace;
}

export interface UpdateItineraryRequest {
  title?: string;
  description?: string;
  duration_minutes?: number;
  estimated_budget?: number;
  start_date?: string;
  pace?: ItineraryPace;
}

export interface UpdateItineraryStatusRequest {
  status: 'draft' | 'active' | 'completed' | 'archived';
}

export interface AddItineraryPlaceRequest {
  place_id: string;
  sequence: number;
  arrival_time?: string;
  departure_time?: string;
}

// Create an itinerary and its initial stops in one atomic call — POST /itineraries/with-places.
export interface CreateItineraryWithPlacesRequest extends CreateItineraryRequest {
  places: AddItineraryPlaceRequest[];
}

export interface UpdateItineraryPlaceRequest {
  sequence?: number;
  arrival_time?: string | null;
  departure_time?: string | null;
}

export interface Itinerary {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  start_date?: string | null;
  pace?: ItineraryPace | null;
  duration_minutes?: number;
  estimated_budget?: number;
  // 'generating' is a client-side pseudo-status for the AI-generation-in-progress
  // UI state (app/(tabs)/itinerary/index.tsx) — the backend's itinerary_status enum
  // never actually returns it (only draft/active/completed/archived).
  status: 'generating' | 'draft' | 'active' | 'completed' | 'archived';
  created_at: string;
  updated_at: string;
}

// GET /itineraries/:id and /itineraries/with-places response shape — itinerary_places
// has no separate id/created_at/updated_at columns (composite PK is itinerary_id+place_id).
export interface ItineraryPlace {
  itinerary_id: string;
  place_id: string;
  sequence: number;
  arrival_time: string | null;
  departure_time: string | null;
  place?: Place;
}
