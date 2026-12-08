export interface User {
  id: string;
  email: string;
  display_name: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserPreferences {
  user_id: string;
  preferred_language: string;
  preferred_transport: string;
  walking_limit_minutes: number;
  budget_level: string;
  notifications_enabled: boolean;
  // NULL until the onboarding flow completes (Continue or Skip) — the root
  // layout's auth guard uses this to redirect first-time users there.
  onboarded_at: string | null;
}

export interface UserReputation {
  user_id?: string;
  local_score: number;
  contributions_count: number;
  is_verified_local: boolean;
  verified_area_id?: string | null;
}

export interface PublicProfile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  reputation: UserReputation;
}

export interface UpdateProfileRequest {
  display_name?: string;
  avatar_url?: string | null;
}

export interface UpsertPreferencesRequest {
  preferred_language?: string;
  preferred_transport?: 'any' | 'walk' | 'transit' | 'drive' | 'bike';
  walking_limit_minutes?: number;
  budget_level?: 'low' | 'medium' | 'high' | 'luxury';
  notifications_enabled?: boolean;
  onboarded_at?: string;
}

export interface UpdateReputationRequest {
  local_score?: number;
  is_verified_local?: boolean;
  verified_area_id?: string | null;
}

// A user's explicit or behavior-inferred interest weight (0-1) for one theme —
// GET/PUT /users/me/theme-affinity/:themeId.
export interface ThemeAffinity {
  user_id: string;
  theme_id: string;
  weight: number;
  source: 'user' | 'behavior';
  updated_at: string;
}
