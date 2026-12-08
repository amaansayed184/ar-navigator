import { useQuery } from '@tanstack/react-query';
import { getStrategies } from '@/services/transport';
import { TransportRequest } from '@/types/api';

const STALE_TIME = 2 * 60 * 1000;

export function useStrategies(params: TransportRequest, enabled: boolean = true) {
  return useQuery({
    queryKey: ['transport', 'strategies', params],
    queryFn: () => getStrategies(params),
    staleTime: STALE_TIME,
    enabled,
  });
}
