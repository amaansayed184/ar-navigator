import { apiClient } from '@/services/api';
import { Theme, Category, Area, Facility, ApiSuccess } from '@/types/api';

export async function getThemes(): Promise<ApiSuccess<Theme[]>> {
  const { data } = await apiClient.get('/themes');
  return data;
}

export async function getCategories(): Promise<ApiSuccess<Category[]>> {
  const { data } = await apiClient.get('/categories');
  return data;
}

export async function getAreas(): Promise<ApiSuccess<Area[]>> {
  const { data } = await apiClient.get('/areas');
  return data;
}

export async function getFacilities(): Promise<ApiSuccess<Facility[]>> {
  const { data } = await apiClient.get('/facilities');
  return data;
}
