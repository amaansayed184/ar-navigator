import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { NavigationEngine, type NavState } from '@/core/nav/navigationEngine';
import { PoseFilter } from '@/core/nav/poseFilter';
import { streetAt, type StepAnchor } from '@/core/nav/streetNames';
import { routeFromLatLngs, toLocal } from '@/core/route/geo';
import type { NavRoute, Vec2 } from '@/core/route/types';
import { useLocationStore, type Fix } from '@/store/locationStore';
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
  const lastPushed = useRef<{ nav: NavState; at: number } | null>(null);
  const [simulate, setSimulate] = useState(false);
  const [headingSource, setHeadingSource] = useState<HeadingSource>('route');

  // ---- real GPS + compass ----
  useEffect(() => {
    if (!engine || !navRoute?.geoOrigin || simulate || external) return;
    const origin = navRoute.geoOrigin;
    const g = engine.geometry;
    engine.reset(); // e.g. coming back from the simulated walk
    const filter = new PoseFilter();
    let lastFix: Fix | null = null;
    let lastHeading: number | null = null;
    let lastNavAt = 0;

    const publish = (now: number) => {
      const pos = filter.position;
      if (!pos) return;
      const h = filter.heading(now);
      const yaw = h.source === 'none' ? yawOf(g.segmentDirection(0)) : h.yaw;
      const state = engine.update({ position: pos, heading: yaw });
      // Like Google Maps: while you're on the route, draw you ON the route (GPS wobble hidden).
      const onRoute =
        !state.offRoute && !state.arrived && state.instruction.maneuver !== 'to-start';
      const shown = onRoute ? g.pointAt(state.progressMeters) : pos;
      poseRef.current = {
        x: shown.x,
        z: shown.z,
        yaw,
        accuracy: lastFix?.accuracy ?? null,
        simulated: false,
      };
      setHeadingSource(
        h.source === 'course' ? 'movement' : h.source === 'compass' ? 'compass' : 'route',
      );
      setNav(state);
      lastNavAt = now;
    };

    const apply = (s: ReturnType<typeof useLocationStore.getState>) => {
      const now = Date.now();
      if (s.heading != null && s.heading !== lastHeading) {
        lastHeading = s.heading;
        filter.updateCompass(s.heading);
      }
      if (s.fix && s.fix !== lastFix) {
        lastFix = s.fix;
        filter.updateFix(
          toLocal(s.fix, origin),
          s.fix.accuracy,
          s.fix.time,
          s.fix.speed,
          s.fix.course,
        );
        publish(now);
      } else if (now - lastNavAt > 250) {
        // compass-only change: turn the view, refresh the HUD at most 4×/s
        publish(now);
      } else if (poseRef.current && filter.position) {
        poseRef.current = { ...poseRef.current, yaw: filter.heading(now).yaw };
      }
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
      const state = engine.update({ position: { x, z }, heading: yaw });
      // Re-render the screen only when something visible changed (or twice a second for the
      // "path is to your left" hint) — the AR view stays smooth while the HUD keeps up.
      const now = Date.now();
      const prev = lastPushed.current;
      if (
        prev &&
        now - prev.at < 500 &&
        !state.waypointReached &&
        state.arrived === prev.nav.arrived &&
        state.offRoute === prev.nav.offRoute &&
        state.segmentIndex === prev.nav.segmentIndex &&
        state.instruction.maneuver === prev.nav.instruction.maneuver &&
        Math.abs(state.progressMeters - prev.nav.progressMeters) < 0.5
      )
        return;
      lastPushed.current = { nav: state, at: now };
      setNav(state);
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
