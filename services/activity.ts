import { apiClient } from '@/services/api';
import { ApiSuccess } from '@/types/api';

export async function logActivity(body: {
  place_id: string;
  event_type: string;
  metadata?: any;
}): Promise<ApiSuccess<any>> {
  const { data } = await apiClient.post('/activity', body);
  return data;
}
