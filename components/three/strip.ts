import * as THREE from 'three';

import type { Vec2 } from '@/core/route/types';

export interface StripData {
  positions: number[];
  along: number[];
  across: number[];
  indices: number[];
}

/**
 * Flat ribbon along a polyline on the ground (y = 0) with mitred joins, so turns stay continuous.
 * `along` = distance from the start (drives chevrons / "walked" fade), `across` = -1..1 side.
 * Route-frame convention: x east, z south (north = -z).
 */
export function buildStrip(points: Vec2[], halfWidth: number, out?: StripData): StripData {
  const data = out ?? { positions: [], along: [], across: [], indices: [] };
  if (points.length < 2) return data;
  const base = data.positions.length / 3;
  let dist = 0;
  const dir = (i: number) => {
    const a = points[Math.max(0, Math.min(points.length - 2, i))]!;
    const b = points[Math.max(1, Math.min(points.length - 1, i + 1))]!;
    const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    return { x: (b.x - a.x) / len, z: (b.z - a.z) / len };
  };
  for (let i = 0; i < points.length; i++) {
    const p = points[i]!;
    if (i > 0) dist += Math.hypot(p.x - points[i - 1]!.x, p.z - points[i - 1]!.z);
    const d1 = dir(i - 1);
    const d2 = dir(i);
    // right-hand normals of the neighbouring segments; their normalised sum is the miter direction
    const n1 = { x: -d1.z, z: d1.x };
    const n2 = { x: -d2.z, z: d2.x };
    let mx = n1.x + n2.x;
    let mz = n1.z + n2.z;
    const ml = Math.hypot(mx, mz) || 1;
    mx /= ml;
    mz /= ml;
    const miter = Math.min(halfWidth / Math.max(0.3, mx * n2.x + mz * n2.z), halfWidth * 2.5);
    data.positions.push(
      p.x - mx * miter,
      0,
      p.z - mz * miter,
      p.x + mx * miter,
      0,
      p.z + mz * miter,
    );
    data.along.push(dist, dist);
    data.across.push(-1, 1);
    if (i < points.length - 1) {
      const a = base + i * 2;
      data.indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  return data;
}

export function stripToGeometry(data: StripData): THREE.BufferGeometry {
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
  geom.setAttribute('aAlong', new THREE.Float32BufferAttribute(data.along, 1));
  geom.setAttribute('aAcross', new THREE.Float32BufferAttribute(data.across, 1));
  geom.setIndex(data.indices);
  geom.computeBoundingSphere();
  return geom;
}
