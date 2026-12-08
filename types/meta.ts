export interface Theme {
  id: string;
  name: string;
  slug: string | null;
  description: string | null;
  icon: string | null;
  created_at: string;
}

export interface CreateThemeRequest {
  name: string;
  slug?: string;
  description?: string | null;
  icon?: string | null;
}

export interface UpdateThemeRequest {
  name?: string;
  slug?: string;
  description?: string | null;
  icon?: string | null;
}

export interface Category {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
  slug: string | null;
  created_at: string;
}

export interface CreateCategoryRequest {
  name: string;
  icon?: string | null;
  color?: string | null;
  slug?: string;
}

export interface UpdateCategoryRequest {
  name?: string;
  icon?: string | null;
  color?: string | null;
  slug?: string;
}

export interface Area {
  id: string;
  name: string;
  city: string | null;
  parent_area_id: string | null;
  slug: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface CreateAreaRequest {
  name: string;
  city?: string | null;
  parent_area_id?: string | null;
  slug?: string;
}

export interface UpdateAreaRequest {
  name?: string;
  city?: string | null;
  parent_area_id?: string | null;
  slug?: string;
}

export interface Facility {
  id: string;
  name: string;
  slug: string | null;
  icon: string | null;
  created_at: string;
}

export interface CreateFacilityRequest {
  name: string;
  slug?: string;
  icon?: string | null;
}

export interface UpdateFacilityRequest {
  name?: string;
  slug?: string;
  icon?: string | null;
}
