import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { fetchWalkingRoute } from '@/services/routing';
import { useLocationStore } from '@/store/locationStore';
import { useNavStore } from '@/store/navStore';

/**
 * Walking route from the user's position (frozen when the destination was chosen) to the destination.
 * Call `recalculate()` to re-route from the current GPS position.
 */
export function useWalkingRoute() {
  const destination = useNavStore((s) => s.destination);
  const origin = useNavStore((s) => s.origin);
  const setOrigin = useNavStore((s) => s.setOrigin);
  const fix = useLocationStore((s) => s.fix);

  // Freeze the origin once GPS is precise enough. The first fix is often a coarse network position
  // tens of metres off, which put users "58 m off route" before they had moved. Waits at most 8 s.
  useEffect(() => {
    if (!destination || origin || !fix) return;
    const waited = Date.now() - useNavStore.getState().chosenAt;
    if (fix.accuracy <= 30 || waited > 8000) setOrigin({ lat: fix.lat, lng: fix.lng });
  }, [destination, origin, fix, setOrigin]);

  const query = useQuery({
    queryKey: ['walking-route', destination?.id, origin?.lat, origin?.lng],
    queryFn: ({ signal }) =>
      fetchWalkingRoute(
        origin!,
        { lat: destination!.latitude, lng: destination!.longitude },
        signal,
      ),
    enabled: !!destination && !!origin,
    staleTime: Infinity,
  });

  const recalculate = () => {
    const latest = useLocationStore.getState().fix;
    if (latest) setOrigin({ lat: latest.lat, lng: latest.lng });
  };

  return { ...query, destination, origin, waitingForGps: !!destination && !origin, recalculate };
}
