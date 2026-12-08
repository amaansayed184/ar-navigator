import { useMutation } from '@tanstack/react-query';
import { logActivity } from '@/services/activity';

export function useLogActivity() {
  return useMutation({
    mutationFn: (body: { place_id: string; event_type: string; metadata?: any }) =>
      logActivity(body),
  });
}
