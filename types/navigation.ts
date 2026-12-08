import type { LatLng } from '@/core/route/types';

/**
 * Destination shape — a subset of IPD-27's `Place` (mobile-app/types/place.ts) so real IPD-27
 * places can be passed in unchanged later.
 */
export interface Place {
  id: string;
  name: string;
  short_description?: string | null;
  address?: string | null;
  city?: string | null;
  latitude: number;
  longitude: number;
  category?: string | null;
  /** Google rating (0-5) and number of reviews, when the place has them */
  rating?: number | null;
  reviewCount?: number | null;
  /** where this destination came from (sample list, search, dropped pin, later: IPD-27 backend) */
  source: 'sample' | 'search' | 'pin' | 'ipd27';
}

export type ManeuverKind =
  | 'depart'
  | 'arrive'
  | 'straight'
  | 'slight-left'
  | 'left'
  | 'sharp-left'
  | 'slight-right'
  | 'right'
  | 'sharp-right'
  | 'uturn'
  | 'roundabout';

export interface RouteStep {
  /** human text, e.g. "Turn left onto Prem J. Ramchandani Road" */
  instruction: string;
  maneuver: ManeuverKind;
  streetName: string;
  /** length of this step (from its maneuver to the next one) */
  distanceMeters: number;
  location: LatLng;
}

export interface WalkingRoute {
  origin: LatLng;
  destination: LatLng;
  coordinates: LatLng[];
  steps: RouteStep[];
  distanceMeters: number;
  durationSeconds: number;
  provider: string;
}
