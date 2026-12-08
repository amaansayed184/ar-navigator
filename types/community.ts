export interface CreateEventRequest {
  place_id?: string | null;
  event_type: string;
  metadata?: any | null;
}

export interface CreateReviewRequest {
  place_id?: string;
  visited_place_id?: string | null;
  rating: number;
  review?: string | null;
}

export interface UpdateReviewRequest {
  rating?: number;
  review?: string | null;
}

export interface CastThemeVoteRequest {
  theme_id: string;
  weight?: number;
}

export interface CreateSuggestionRequest {
  field: string;
  suggested_value: string;
}

export interface UpdateSuggestionStatusRequest {
  status: 'approved' | 'rejected';
}

export interface Suggestion {
  id: string;
  place_id: string;
  user_id: string;
  field: string;
  suggested_value: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
}

// GET /users/me/suggestions joins the place name server-side, same reasoning
// as ThemeVoteWithPlace below.
export interface SuggestionWithPlace extends Suggestion {
  place_name: string;
}

export interface CreateStoryRequest {
  title: string;
  body: string;
  audio_url?: string;
  type?: 'general' | 'historical' | 'personal' | 'guide';
}

export interface UpdateStoryRequest {
  title?: string;
  body?: string;
  audio_url?: string;
  type?: 'general' | 'historical' | 'personal' | 'guide';
}

export interface PublishStoryRequest {
  status: 'draft' | 'published' | 'archived';
}

export interface CreateMediaRequest {
  storage_path: string;
  public_url?: string;
  type?: 'image' | 'video' | 'audio';
  source?: 'user' | 'official' | 'partner';
}

export interface UpdateMediaRequest {
  is_primary: boolean;
}

// Response shape for GET /users/me/theme-votes — a user's own vote, with the
// place/theme names joined in server-side since a bare theme_id+weight isn't
// useful for a "your contributions" list.
export interface ThemeVoteWithPlace {
  id: string;
  place_id: string;
  place_name: string;
  theme_id: string;
  theme_name: string;
  weight: number;
  created_at: string;
}

export interface Review {
  id: string;
  place_id: string;
  user_id: string;
  rating: number;
  review?: string | null;
  helpful_count: number;
  created_at: string;
  updated_at: string;
  user_profile?: {
    id: string;
    display_name: string;
    avatar_url: string | null;
  };
}

// GET /users/me/reviews joins the place name server-side, same reasoning as
// ThemeVoteWithPlace above.
export interface ReviewWithPlace extends Review {
  place_name: string;
}
