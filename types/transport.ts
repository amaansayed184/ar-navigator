export interface TransportHub {
  id: string;
  mode_id: string;
  name: string;
  latitude: number;
  longitude: number;
  address: string | null;
  operating_hours?: any | null;
  metadata?: any | null;
  created_at: string;
  updated_at: string;
}

export interface CreateTransportHubRequest {
  mode_id: string;
  name: string;
  latitude: number | null;
  longitude: number | null;
  address?: string | null;
  operating_hours?: any | null;
  metadata?: any | null;
}

export interface UpdateTransportHubRequest {
  mode_id?: string;
  name?: string;
  latitude?: number | null;
  longitude?: number | null;
  address?: string | null;
  operating_hours?: any | null;
  metadata?: any | null;
}

export interface TransportRequest {
  origin: Record<string, any>;
  destinationPlaceId: string;
  preferredTransport?:
    | 'walk'
    | 'taxi'
    | 'auto-rickshaw'
    | 'metro'
    | 'bus'
    | 'local-train'
    | 'ferry'
    | 'parking'
    | 'airport';
  walkingLimitMinutes?: number;
  budget?: number | null;
  availableTimeMinutes?: number;
  avoidModes?: string[];
  accessibilityNeeds?: boolean;
}

export interface BestTransportQuery {
  lat: number | null;
  lng: number | null;
}

export interface TransportLeg {
  mode:
    | 'walk'
    | 'taxi'
    | 'auto-rickshaw'
    | 'metro'
    | 'bus'
    | 'local-train'
    | 'ferry'
    | 'parking'
    | 'airport';
  from: Record<string, any>;
  to: Record<string, any>;
  distanceMeters: number;
  durationMinutes: number;
  cost: number;
  source: 'hub_route_cache' | 'route_cache' | 'place_transport' | 'google_live' | 'estimated';
}

export interface TransportStrategy {
  legs: TransportLeg[];
  totalDurationMinutes: number;
  totalCost: number;
  totalWalkingMinutes: number;
  scores: Record<string, any>;
  overallScore: number;
}

export interface TransportMode {
  id: string;
  name: string;
  slug: string | null;
  icon: string | null;
  created_at: string;
}

export interface CreateTransportModeRequest {
  name: string;
  slug?: string;
  icon?: string | null;
  comfort_rating?: number;
  cost_per_km?: number;
  base_fare?: number;
  avg_speed_kmph?: number;
}

export interface UpdateTransportModeRequest {
  name?: string;
  slug?: string;
  icon?: string | null;
  comfort_rating?: number;
  cost_per_km?: number;
  base_fare?: number;
  avg_speed_kmph?: number;
}

export interface RouteCache {
  id: string;
  source_place_id: string;
  destination_place_id: string;
  mode_id: string;
  distance_meters: number;
  duration_minutes: number;
  estimated_cost: number | null;
  polyline: string | null;
  provider: string;
  expires_at: string | null;
  updated_at: string;
}

export interface HubRouteCache {
  id: string;
  source_hub_id: string;
  destination_hub_id: string;
  mode_id: string;
  distance_meters: number;
  duration_minutes: number;
  estimated_cost: number | null;
  provider: string;
  expires_at: string | null;
  updated_at: string;
}
