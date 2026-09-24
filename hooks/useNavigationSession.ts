import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { NavigationEngine, type NavState } from '@/core/nav/navigationEngine';
import { streetAt, type StepAnchor } from '@/core/nav/streetNames';
import { routeFromLatLngs, toLocal } from '@/core/route/geo';
import type { NavRoute, Vec2 } from '@/core/route/types';
import { useLocationStore } from '@/store/locationStore';
import type { Place, WalkingRoute } from '@/types/navigation';

export type HeadingSource = 'compass' | 'movement' | 'route' | 'simulated';

/** Latest user pose in the route frame (x east, z south, yaw CCW from north). Read per frame by 3D views. */
export interface LivePose {
  x: number;
  z: number;
  yaw: number;
  accuracy: number | null;
  simulated: boolean;
}

const WALK_SPEED = 1.4; // m/s for the simulated walk
const DEG = Math.PI / 180;

function yawOf(dir: Vec2): number {
  return Math.atan2(-dir.x, -dir.z);
}

/**
 * Drives navigation for one route: converts GPS/compass (or a simulated walk) into route-frame
 * poses, runs the navigation engine and exposes state for the HUD. Shared by V1 (3D) and V2 (AR).
 */
export function useNavigationSession(
  route: WalkingRoute | undefined,
  destination: Place | null,
  /** true while an external tracker (AR camera) supplies poses via `pushPose` instead of GPS */
  external = false,
) {
  const navRoute: NavRoute | null = useMemo(() => {
    if (!route || !destination) return null;
    return routeFromLatLngs(
      { id: destination.id, name: destination.name, subtitle: destination.address ?? undefined },
      route.coordinates,
      { startLatLng: route.origin, destinationLatLng: route.destination },
    );
  }, [route, destination]);

  const engine = useMemo(() => (navRoute ? new NavigationEngine(navRoute) : null), [navRoute]);
  const anchors: StepAnchor[] = useMemo(() => {
    if (!route || !navRoute?.geoOrigin) return [];
    return route.steps.map((s) => ({
      local: toLocal(s.location, navRoute.geoOrigin!),
      streetName: s.streetName,
      maneuver: s.maneuver,
    }));
  }, [route, navRoute]);

  const poseRef = useRef<LivePose | null>(null);
  const [nav, setNav] = useState<NavState | null>(null);
  const [simulate, setSimulate] = useState(false);
  const [headingSource, setHeadingSource] = useState<HeadingSource>('route');

  // ---- real GPS + compass ----
  useEffect(() => {
    if (!engine || !navRoute?.geoOrigin || simulate || external) return;
    const origin = navRoute.geoOrigin;
    engine.reset(); // e.g. coming back from the simulated walk
    let lastMove: Vec2 | null = null;
    let courseYaw: number | null = null;

    const apply = (s: ReturnType<typeof useLocationStore.getState>) => {
      if (!s.fix) return;
      const pos = toLocal(s.fix, origin);
      if (!lastMove) lastMove = pos;
      else if (Math.hypot(pos.x - lastMove.x, pos.z - lastMove.z) > 3) {
        // direction of travel — heading fallback when there is no compass (e.g. browsers)
        courseYaw = yawOf({ x: pos.x - lastMove.x, z: pos.z - lastMove.z });
        lastMove = pos;
      }
      let yaw: number;
      let source: HeadingSource;
      if (s.heading != null) {
        yaw = -s.heading * DEG; // compass: clockwise from north → route yaw: CCW from -z (north)
        source = 'compass';
      } else if (courseYaw != null) {
        yaw = courseYaw;
        source = 'movement';
      } else {
        yaw = yawOf(engine.geometry.segmentDirection(0));
        source = 'route';
      }
      poseRef.current = { x: pos.x, z: pos.z, yaw, accuracy: s.fix.accuracy, simulated: false };
      setHeadingSource(source);
      setNav(engine.update({ position: pos, heading: yaw }));
    };

    apply(useLocationStore.getState());
    return useLocationStore.subscribe(apply);
  }, [engine, navRoute, simulate, external]);

  // ---- external tracker (V2: AR camera pose converted into the route frame) ----
  const pushPose = useCallback(
    (x: number, z: number, yaw: number, accuracy: number | null) => {
      if (!engine) return;
      poseRef.current = { x, z, yaw, accuracy, simulated: false };
      setHeadingSource('compass');
      setNav(engine.update({ position: { x, z }, heading: yaw }));
    },
    [engine],
  );

  // ---- simulated walk (demo / desktop testing; clearly labelled in the UI) ----
  useEffect(() => {
    if (!engine || !simulate) return;
    engine.reset();
    const g = engine.geometry;
    let along = 0;
    let id: ReturnType<typeof setInterval> | undefined;
    const tick = () => {
      along = Math.min(g.total, along + WALK_SPEED * 0.1);
      const p = g.pointAt(along);
      const yaw = yawOf(g.directionAt(along));
      poseRef.current = { x: p.x, z: p.z, yaw, accuracy: null, simulated: true };
      setHeadingSource('simulated');
      const state = engine.update({ position: p, heading: yaw });
      setNav(state);
      if (state.arrived) clearInterval(id);
    };
    id = setInterval(tick, 100);
    tick();
    return () => clearInterval(id);
  }, [engine, simulate]);

  // street name for the next maneuver ("Turn left onto MG Road")
  const nextStreet = useMemo(() => {
    if (!nav || !engine || nav.arrived || nav.instruction.maneuver === 'arrive') return null;
    const at = engine.geometry.pointAt(nav.progressMeters + nav.instruction.distanceMeters);
    return streetAt(at, anchors);
  }, [nav, engine, anchors]);

  return {
    navRoute,
    engine,
    nav,
    poseRef,
    simulate,
    setSimulate,
    headingSource,
    nextStreet,
    pushPose,
  };
}
