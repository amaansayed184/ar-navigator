import { apiClient } from '@/services/api';
import { TransportStrategy, TransportRequest, ApiSuccess } from '@/types/api';

export async function getStrategies(
  params: TransportRequest,
): Promise<ApiSuccess<TransportStrategy[]>> {
  const { data } = await apiClient.post('/transport/strategies', params);
  return data;
}
