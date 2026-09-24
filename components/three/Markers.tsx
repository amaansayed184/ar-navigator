import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';

import type { RouteGeometry } from '@/core/route/geometry';

const DEST_RED = '#ef4444';

/** Big floating arrow over the next turn, facing the approaching user and pointing where to go. */
export function TurnSign({
  geometry,
  nextVertex,
  color,
  scale = 4,
}: {
  geometry: RouteGeometry;
  /** index of the next route vertex (segmentIndex + 1) */
  nextVertex: number;
  color: string;
  scale?: number;
}) {
  const shapeGeom = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0.55, 0);
    s.lineTo(0.05, 0.45);
    s.lineTo(0.05, 0.17);
    s.lineTo(-0.5, 0.17);
    s.lineTo(-0.5, -0.17);
    s.lineTo(0.05, -0.17);
    s.lineTo(0.05, -0.45);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.1,
      bevelEnabled: true,
      bevelSize: 0.03,
      bevelThickness: 0.03,
      bevelSegments: 2,
    });
    g.center();
    return g;
  }, []);

  // the next vertex where the route actually turns (≥ 20°)
  const sign = useMemo(() => {
    for (let i = Math.max(1, nextVertex); i < geometry.points.length - 1; i++) {
      const angle = geometry.turnAngleAt(i);
      if (Math.abs(angle) < (20 * Math.PI) / 180) continue;
      const inc = geometry.segmentDirection(i - 1);
      return { p: geometry.points[i]!, angle, yaw: Math.atan2(-inc.x, -inc.z) };
    }
    return null;
  }, [geometry, nextVertex]);

  const group = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (group.current)
      group.current.position.y = scale * 1.3 + Math.sin(state.clock.elapsedTime * 2.2) * 0.25;
  });

  if (!sign) return null;
  return (
    <group ref={group} position={[sign.p.x, scale * 1.3, sign.p.z]} rotation={[0, sign.yaw, 0]}>
      <mesh
        geometry={shapeGeom}
        scale={scale}
        rotation={[0, 0, Math.atan2(Math.cos(sign.angle), Math.sin(sign.angle))]}
        renderOrder={6}
      >
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.35}
          roughness={0.35}
          depthTest={false}
          transparent
        />
      </mesh>
    </group>
  );
}

/** Red map pin + pulsing ring + faint beam at the destination. */
export function DestinationPin({
  x,
  z,
  scale = 3,
  arrived,
}: {
  x: number;
  z: number;
  scale?: number;
  arrived: boolean;
}) {
  const pin = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (pin.current) {
      pin.current.rotation.y = t * 0.8;
      pin.current.position.y =
        scale * 0.2 +
        (arrived ? Math.abs(Math.sin(t * 4)) * scale * 0.2 : Math.sin(t * 2) * scale * 0.06);
    }
    if (ring.current) ring.current.scale.setScalar(1 + 0.3 * ((t * 0.8) % 1));
  });
  return (
    <group position={[x, 0, z]}>
      <group ref={pin}>
        <mesh position={[0, scale * 0.25, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[scale * 0.17, scale * 0.5, 32]} />
          <meshStandardMaterial color={DEST_RED} emissive="#7a0d05" roughness={0.45} />
        </mesh>
        <mesh position={[0, scale * 0.58, 0]}>
          <sphereGeometry args={[scale * 0.22, 32, 16]} />
          <meshStandardMaterial color={DEST_RED} emissive="#7a0d05" roughness={0.45} />
        </mesh>
        <mesh position={[0, scale * 0.58, scale * 0.17]}>
          <sphereGeometry args={[scale * 0.09, 16, 8]} />
          <meshStandardMaterial color="#ffffff" emissive="#555555" />
        </mesh>
      </group>
      <mesh position={[0, scale * 6, 0]}>
        <cylinderGeometry args={[scale * 0.05, scale * 0.05, scale * 12, 12, 1, true]} />
        <meshBasicMaterial color={DEST_RED} transparent opacity={0.22} depthWrite={false} />
      </mesh>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.08, 0]}>
        <ringGeometry args={[scale * 0.45, scale * 0.6, 48]} />
        <meshBasicMaterial color={DEST_RED} transparent opacity={0.8} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** The user: a navigation chevron (Google-Maps-style puck) with a GPS accuracy halo. */
export function UserPuck({
  poseRef,
  color,
}: {
  poseRef: React.RefObject<{ x: number; z: number; yaw: number; accuracy: number | null } | null>;
  color: string;
}) {
  const group = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Mesh>(null);
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 1.2);
    s.lineTo(0.85, -0.8);
    s.lineTo(0, -0.35);
    s.lineTo(-0.85, -0.8);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: false });
    g.rotateX(-Math.PI / 2); // lies flat, tip towards -z (forward)
    return g;
  }, []);
  useFrame(() => {
    const p = poseRef.current;
    if (!p || !group.current) return;
    group.current.position.set(p.x, 0.3, p.z);
    group.current.rotation.y = p.yaw;
    if (halo.current) {
      halo.current.visible = p.accuracy != null;
      halo.current.scale.setScalar(Math.max(2, p.accuracy ?? 0));
    }
  });
  return (
    <group ref={group}>
      <mesh ref={halo} rotation={[-Math.PI / 2, 0, 0]} renderOrder={7}>
        <circleGeometry args={[1, 48]} />
        <meshBasicMaterial
          color="#3b82f6"
          transparent
          opacity={0.14}
          depthTest={false}
          depthWrite={false}
        />
      </mesh>
      <mesh geometry={shape} renderOrder={8}>
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.5}
          depthTest={false}
          transparent
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} renderOrder={7}>
        <circleGeometry args={[1.5, 40]} />
        <meshBasicMaterial
          color="#ffffff"
          transparent
          opacity={0.9}
          depthTest={false}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
