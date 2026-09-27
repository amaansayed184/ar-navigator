import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';

import { fetchWalkingRoute } from '@/services/routing';
import { useLocationStore } from '@/store/locationStore';
import { useNavStore } from '@/store/navStore';

/** longest wait for a precise GPS fix before routing from whatever fix we have */
const MAX_GPS_WAIT_MS = 5000;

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
  // tens of metres off, which put users "58 m off route" before they had moved. A real timer caps
  // the wait at MAX_GPS_WAIT_MS even if no new fix arrives (standing still).
  useEffect(() => {
    if (!destination || origin) return;
    if (fix && fix.accuracy <= 30) {
      setOrigin({ lat: fix.lat, lng: fix.lng });
      return;
    }
    const left = MAX_GPS_WAIT_MS - (Date.now() - useNavStore.getState().chosenAt);
    const t = setTimeout(
      () => {
        const latest = useLocationStore.getState().fix;
        if (latest && !useNavStore.getState().origin)
          setOrigin({ lat: latest.lat, lng: latest.lng });
      },
      Math.max(0, left),
    );
    return () => clearTimeout(t);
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
    // the service already falls back to a second router; one quick retry is enough
    retry: 1,
    retryDelay: 500,
  });

  const recalculate = () => {
    const latest = useLocationStore.getState().fix;
    if (latest) setOrigin({ lat: latest.lat, lng: latest.lng });
  };

  return { ...query, destination, origin, waitingForGps: !!destination && !origin, recalculate };
}
