import { useEffect, useRef, useState } from 'react';

import type { NavState } from '@/core/nav/navigationEngine';

/**
 * Re-plans the route from the current GPS position when the user has been off route for a while
 * (e.g. took another street, or the route started from a poor first GPS fix). Used by 3D and AR.
 * Returns a status text for the HUD while rerouting.
 */
export function useAutoReroute(
  nav: NavState | null,
  recalculate: () => void,
  routeData: unknown,
  enabled = true,
): string | null {
  const [status, setStatus] = useState<string | null>(null);
  const offSince = useRef<number | null>(null);
  const lastReroute = useRef(0);

  useEffect(() => {
    if (!enabled || !nav || nav.arrived) return;
    if (!nav.offRoute) {
      offSince.current = null;
      return;
    }
    const now = Date.now();
    offSince.current ??= now;
    // 6 s off route; at most one reroute every 15 s so GPS wobble can't cause a reroute storm
    if (now - offSince.current > 6000 && now - lastReroute.current > 15000) {
      lastReroute.current = now;
      offSince.current = null;
      setStatus('Rerouting…');
      recalculate();
    }
  }, [nav, enabled, recalculate]);

  // a new route arrived → clear the status
  useEffect(() => {
    setStatus(null);
  }, [routeData]);

  return status;
}
