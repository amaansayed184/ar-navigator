import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';

import type { NavState } from '@/core/nav/navigationEngine';
import type { RouteGeometry } from '@/core/route/geometry';
import type { LivePose } from '@/hooks/useNavigationSession';
import type { OsmScene } from '@/services/osmScene';

import { City, type CityColors } from './City';
import { DestinationPin, TurnSign, UserPuck } from './Markers';
import { RouteRibbon } from './RouteRibbon';

export type CameraMode = 'follow' | 'overview';

export interface ScreenPoint {
  x: number;
  y: number;
  /** false when behind the camera or off-screen */
  visible: boolean;
}

interface NavSceneProps {
  geometry: RouteGeometry;
  nav: NavState | null;
  poseRef: React.RefObject<LivePose | null>;
  osm: OsmScene | null;
  mode: CameraMode;
  accent: string;
  city: CityColors;
  sky: string;
  /** called ~10×/s with the destination label's screen position */
  onDestinationScreen?: (p: ScreenPoint) => void;
}

const _v = new THREE.Vector3();

function lerpAngle(a: number, b: number, t: number): number {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * t;
}

/** Smooths the (1 Hz, jittery) GPS pose and drives the follow / overview camera. */
function CameraRig({
  poseRef,
  displayRef,
  mode,
  bounds,
}: {
  poseRef: React.RefObject<LivePose | null>;
  displayRef: React.RefObject<LivePose | null>;
  mode: CameraMode;
  bounds: { cx: number; cz: number; size: number };
}) {
  const { camera, size } = useThree();
  const target = useRef(new THREE.Vector3());
  useFrame((_, dt) => {
    const p = poseRef.current;
    if (!p) return;
    const k = 1 - Math.exp(-dt * 4);
    const d = displayRef.current ?? { ...p };
    d.x += (p.x - d.x) * k;
    d.z += (p.z - d.z) * k;
    d.yaw = lerpAngle(d.yaw, p.yaw, 1 - Math.exp(-dt * 3));
    d.accuracy = p.accuracy;
    d.simulated = p.simulated;
    displayRef.current = d;

    const fx = -Math.sin(d.yaw);
    const fz = -Math.cos(d.yaw);
    const camGoal = new THREE.Vector3();
    const lookGoal = new THREE.Vector3();
    if (mode === 'follow') {
      // behind and above the user, heading-up (like Google Maps' 3D navigation view)
      camGoal.set(d.x - fx * 18, 12, d.z - fz * 18);
      lookGoal.set(d.x + fx * 14, 0, d.z + fz * 14);
    } else {
      // fit the route in the narrower field of view (portrait phones are much narrower than tall)
      const vfov = ((camera as THREE.PerspectiveCamera).fov * Math.PI) / 180;
      const hfov = 2 * Math.atan(Math.tan(vfov / 2) * (size.width / size.height));
      const dist = ((bounds.size / 2 + 30) / Math.tan(Math.min(vfov, hfov) / 2)) * 1.1;
      camGoal.set(bounds.cx, dist * 0.94, bounds.cz + dist * 0.34);
      lookGoal.set(bounds.cx, 0, bounds.cz);
    }
    const kc = 1 - Math.exp(-dt * 2.5);
    camera.position.lerp(camGoal, kc);
    target.current.lerp(lookGoal, kc);
    camera.lookAt(target.current);
  });
  return null;
}

/** Projects the destination label anchor to screen pixels for the React Native overlay. */
function DestinationProjector({
  x,
  z,
  height,
  onScreen,
}: {
  x: number;
  z: number;
  height: number;
  onScreen?: (p: ScreenPoint) => void;
}) {
  const { camera, size } = useThree();
  const last = useRef(0);
  useFrame((state) => {
    if (!onScreen || state.clock.elapsedTime - last.current < 0.1) return;
    last.current = state.clock.elapsedTime;
    _v.set(x, height, z).project(camera);
    const inFront = _v.z < 1;
    onScreen({
      x: ((_v.x + 1) / 2) * size.width,
      y: ((1 - _v.y) / 2) * size.height,
      visible: inFront && Math.abs(_v.x) < 1.1 && Math.abs(_v.y) < 1.1,
    });
  });
  return null;
}

export function NavScene({
  geometry,
  nav,
  poseRef,
  osm,
  mode,
  accent,
  city,
  sky,
  onDestinationScreen,
}: NavSceneProps) {
  const displayRef = useRef<LivePose | null>(null);
  const end = geometry.points[geometry.points.length - 1]!;
  const bounds = useMemo(() => {
    const xs = geometry.points.map((p) => p.x);
    const zs = geometry.points.map((p) => p.z);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minZ = Math.min(...zs);
    const maxZ = Math.max(...zs);
    return {
      cx: (minX + maxX) / 2,
      cz: (minZ + maxZ) / 2,
      size: Math.max(maxX - minX, maxZ - minZ),
    };
  }, [geometry]);

  return (
    <>
      <color attach="background" args={[sky]} />
      {/* distance fog only in the street-level follow view; the overview sees the whole route */}
      <fog attach="fog" args={mode === 'follow' ? [sky, 180, 520] : [sky, 3000, 6000]} />
      <hemisphereLight args={['#ffffff', '#5b6273', 1.6]} />
      <directionalLight position={[80, 160, 60]} intensity={1.6} />
      <City scene={osm} colors={city} />
      <RouteRibbon geometry={geometry} progress={nav?.progressMeters ?? 0} color={accent} />
      {nav && !nav.arrived && (
        <TurnSign geometry={geometry} nextVertex={nav.segmentIndex + 1} color={accent} />
      )}
      <DestinationPin x={end.x} z={end.z} arrived={!!nav?.arrived} />
      <UserPuck poseRef={displayRef} color={accent} />
      <CameraRig poseRef={poseRef} displayRef={displayRef} mode={mode} bounds={bounds} />
      <DestinationProjector x={end.x} z={end.z} height={4.5} onScreen={onDestinationScreen} />
    </>
  );
}
