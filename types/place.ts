import { Theme, Facility } from './meta';
import { TransportHub } from './transport';
import { Review } from './community';

export interface PlaceMetadata {
  place_id: string;
  visit_duration_min: number | null;
  visit_duration_max: number | null;
  average_cost: number | null;
  best_visit_time: string | null;
  difficulty: string | null;
  noise_level: string | null;
  hidden_gem: boolean;
  verified: boolean;
  family_friendly: boolean;
  wheelchair_accessible: boolean;
  priority_score: number | null;
  average_rating: number | null;
  review_count: number;
  visit_count: number;
  save_count: number;
  updated_at: string;
}

export interface Place {
  id: string;
  google_place_id: string | null;
  area_id: string | null;
  category_id: string | null;
  name: string;
  short_description: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  latitude: number;
  longitude: number;
  website: string | null;
  phone: string | null;
  opening_hours?: any | null;
  price_level: number | null;
  source: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  google_rating: number | null;
  google_review_count: number | null;
  metadata?: PlaceMetadata;
}

export interface CreatePlaceRequest {
  google_place_id?: string | null;
  area_id?: string | null;
  category_id?: string | null;
  name: string;
  short_description?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  latitude: number | null;
  longitude: number | null;
  website?: string | null;
  phone?: string | null;
  opening_hours?: any | null;
  price_level?: number | null;
  source?: string | null;
  is_active?: boolean;
}

export interface UpdatePlaceRequest {
  google_place_id?: string | null;
  area_id?: string | null;
  category_id?: string | null;
  name?: string;
  short_description?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  website?: string | null;
  phone?: string | null;
  opening_hours?: any | null;
  price_level?: number | null;
  source?: string | null;
  is_active?: boolean;
}

export interface UpdatePlaceMetadataRequest {
  visit_duration_min?: number | null;
  visit_duration_max?: number | null;
  average_cost?: number | null;
  best_visit_time?: string | null;
  difficulty?: string | null;
  noise_level?: string | null;
  hidden_gem?: boolean | null;
  verified?: boolean | null;
  family_friendly?: boolean | null;
  wheelchair_accessible?: boolean | null;
  priority_score?: number | null;
}

export type PlaceThemeResponse = Theme & Record<string, any>;

export interface LinkThemeRequest {
  theme_id: string;
  strength?: number;
}

export interface UpdateThemeStrengthRequest {
  strength: number;
}

export interface LinkFacilityRequest {
  facility_id: string;
}

export type PlaceTransportResponse = TransportHub & Record<string, any>;

export interface LinkTransportRequest {
  hub_id: string;
  walking_distance_meters: number;
  walking_time_minutes: number;
  is_primary?: boolean;
  accessibility_notes?: string | null;
  notes?: string | null;
}

export interface UpdateTransportLinkRequest {
  walking_distance_meters?: number;
  walking_time_minutes?: number;
  is_primary?: boolean;
  accessibility_notes?: string | null;
  notes?: string | null;
}

export interface CreateVisitedPlaceRequest {
  place_id: string;
  visited_at?: string | null;
  duration_minutes?: number | null;
  rating?: number | null;
  notes?: string | null;
}

export interface UpdateVisitedPlaceRequest {
  visited_at?: string | null;
  duration_minutes?: number | null;
  rating?: number | null;
  notes?: string | null;
}

export interface CreateSavedPlaceRequest {
  place_id: string;
  note?: string | null;
}

export interface UpdateSavedPlaceRequest {
  note?: string | null;
}

export interface PlaceMedia {
  id: string;
  place_id: string;
  storage_path: string;
  public_url: string | null;
  url: string;
  media_type: string | null;
  source: 'user' | 'official' | 'partner' | null;
  is_primary: boolean;
  created_at: string;
}

export interface SavedStatusResponse {
  is_saved: boolean;
  saved_place_id: string | null;
}

// GET /places/nearby viewport-search params — the alternative to the
// lat/lng/radius_m mode, for map-pan-driven "search this area" queries.
export interface NearbyBboxParams {
  bbox_west: number;
  bbox_south: number;
  bbox_east: number;
  bbox_north: number;
  category_id?: string;
}

// GET /places/:id/detail response — replaces the ~7 separate Place Detail calls.
export interface PlaceDetailAggregate extends Place {
  themes: PlaceThemeResponse[];
  facilities: Facility[];
  transport_hubs: PlaceTransportResponse[];
  reviews_preview: Review[];
  reviews_total: number;
  media: PlaceMedia[];
  theme_votes: { theme_id: string; total_weight: number; vote_count: number }[];
}
