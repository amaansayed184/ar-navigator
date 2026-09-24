import { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import type { OsmScene } from '@/services/osmScene';

import { buildStrip, stripToGeometry, type StripData } from './strip';

export interface CityColors {
  ground: string;
  roadMajor: string;
  roadMinor: string;
  path: string;
  building: string;
}

/** Ground + OSM streets (flat ribbons) + OSM buildings (extruded footprints), each merged into one mesh. */
export function City({ scene, colors }: { scene: OsmScene | null; colors: CityColors }) {
  const roads = useMemo(() => {
    if (!scene) return null;
    const groups: Record<'major' | 'minor' | 'path', StripData> = {
      major: { positions: [], along: [], across: [], indices: [] },
      minor: { positions: [], along: [], across: [], indices: [] },
      path: { positions: [], along: [], across: [], indices: [] },
    };
    for (const r of scene.roads) buildStrip(r.points, r.width / 2, groups[r.kind]);
    return {
      major: stripToGeometry(groups.major),
      minor: stripToGeometry(groups.minor),
      path: stripToGeometry(groups.path),
    };
  }, [scene]);

  const buildings = useMemo(() => {
    if (!scene?.buildings.length) return null;
    const parts: THREE.BufferGeometry[] = [];
    for (const b of scene.buildings) {
      // shape space (x, -z) → after rotateX(-90°) the extrusion depth becomes height (+y)
      const shape = new THREE.Shape(b.footprint.map((p) => new THREE.Vector2(p.x, -p.z)));
      const g = new THREE.ExtrudeGeometry(shape, { depth: b.height, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      parts.push(g.index ? g.toNonIndexed() : g);
    }
    const merged = mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    merged?.computeVertexNormals();
    return merged;
  }, [scene]);

  return (
    <group>
      {/* ground sits well below the streets so they don't z-fight at overview distances;
          streets are unlit flat colours, like a map */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6, 0]}>
        <planeGeometry args={[6000, 6000]} />
        <meshStandardMaterial color={colors.ground} roughness={1} />
      </mesh>
      {roads && (
        <>
          <mesh geometry={roads.major} position={[0, -0.2, 0]}>
            <meshBasicMaterial color={colors.roadMajor} side={THREE.DoubleSide} />
          </mesh>
          <mesh geometry={roads.minor} position={[0, -0.3, 0]}>
            <meshBasicMaterial color={colors.roadMinor} side={THREE.DoubleSide} />
          </mesh>
          <mesh geometry={roads.path} position={[0, -0.1, 0]}>
            <meshBasicMaterial color={colors.path} side={THREE.DoubleSide} />
          </mesh>
        </>
      )}
      {buildings && (
        <mesh geometry={buildings}>
          <meshStandardMaterial
            color={colors.building}
            roughness={0.9}
            transparent
            opacity={0.92}
          />
        </mesh>
      )}
    </group>
  );
}
