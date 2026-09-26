import type { Vec2 } from '../route/types';

export interface GroundHit {
  /** world height of the hit */
  y: number;
  /** true for a detected plane (reliable), false for a single feature point (noisy but instant) */
  plane: boolean;
}

/**
 * Ground height from AR hit tests aimed at the ground a couple of metres ahead. Only hits 0.5–2.2 m
 * below the phone count (no table tops, car roofs or ceilings). Planes win over feature points;
 * the median rejects stray points on kerbs or bags.
 */
export function groundFromHits(hits: GroundHit[], cameraY: number): number | null {
  const plausible = hits.filter((h) => h.y <= cameraY - 0.5 && h.y >= cameraY - 2.2);
  const planes = plausible.filter((h) => h.plane);
  const pick = (planes.length ? planes : plausible).map((h) => h.y).sort((a, b) => a - b);
  if (!pick.length) return null;
  return pick[Math.floor(pick.length / 2)]!;
}

export interface YawFit {
  /** add to the route placement yaw (radians) */
  delta: number;
  /** RMS disagreement between the two tracks after rotation (metres) */
  rms: number;
  /** extent of the walk (metres) — longer walks give a more reliable direction */
  spread: number;
}

/**
 * Best-fit rotation between the walk as seen by AR tracking (converted into the route frame with
 * the current placement) and the same walk according to GPS (route frame). 2D Procrustes on the
 * centred tracks: robust to GPS noise because every sample contributes, not just two endpoints.
 * Returns null if the walk is too short to tell a direction.
 */
export function fitYawFromTracks(ar: Vec2[], gps: Vec2[], minSpread = 10): YawFit | null {
  const n = Math.min(ar.length, gps.length);
  if (n < 3) return null;
  const mean = (pts: Vec2[]) => ({
    x: pts.slice(0, n).reduce((s, p) => s + p.x, 0) / n,
    z: pts.slice(0, n).reduce((s, p) => s + p.z, 0) / n,
  });
  const ma = mean(ar);
  const mg = mean(gps);
  let spread = 0;
  let dot = 0;
  let cross = 0;
  for (let i = 0; i < n; i++) {
    const a = { x: ar[i]!.x - ma.x, z: ar[i]!.z - ma.z };
    const g = { x: gps[i]!.x - mg.x, z: gps[i]!.z - mg.z };
    spread = Math.max(spread, Math.hypot(a.x, a.z) * 2);
    dot += a.x * g.x + a.z * g.z;
    cross += a.x * g.z - a.z * g.x;
  }
  if (spread < minSpread) return null;
  const delta = Math.atan2(cross, dot);
  // residual: rotate GPS by delta (same convention as rotateY) and compare with AR
  const c = Math.cos(delta);
  const s = Math.sin(delta);
  let sq = 0;
  for (let i = 0; i < n; i++) {
    const g = { x: gps[i]!.x - mg.x, z: gps[i]!.z - mg.z };
    const rx = g.x * c + g.z * s;
    const rz = -g.x * s + g.z * c;
    sq += (ar[i]!.x - ma.x - rx) ** 2 + (ar[i]!.z - ma.z - rz) ** 2;
  }
  return { delta, rms: Math.sqrt(sq / n), spread };
}
