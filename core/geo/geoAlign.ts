import type { Vec2 } from '../route/types';

/**
 * Geo alignment maths (pure): where to put a north-aligned route frame inside the AR world so that
 * the user's GPS position lands on the camera and the compass north lands on AR "north".
 *
 * Conventions: AR/route yaw is counter-clockwise from -z (radians); compass heading is clockwise from
 * true north (radians). In the route frame north is -z, so a compass heading h has route yaw -h.
 */

export interface RoutePlacement {
  /** route root position in the AR world (x, z); y comes from the detected floor */
  x: number;
  z: number;
  /** route root rotation about +y */
  yaw: number;
}

/** Rotates (x, z) about +y by `yaw`, matching three.js Object3D.rotation.y. */
export function rotateY(p: Vec2, yaw: number): Vec2 {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return { x: p.x * c + p.z * s, z: -p.x * s + p.z * c };
}

/**
 * @param camera        camera position in the AR world (x, z)
 * @param cameraArYaw   camera heading in the AR world (yaw convention above)
 * @param compassHeading camera heading from the compass (clockwise from north, radians)
 * @param userInRoute   user's GPS position expressed in the route frame (toLocal(fix, geoOrigin))
 */
export function computePlacement(
  camera: Vec2,
  cameraArYaw: number,
  compassHeading: number,
  userInRoute: Vec2,
): RoutePlacement {
  const yaw = cameraArYaw + compassHeading;
  const offset = rotateY(userInRoute, yaw);
  return { x: camera.x - offset.x, z: camera.z - offset.z, yaw };
}

/**
 * Gentle GPS drift correction. `predicted` is where AR tracking thinks the user is (route frame),
 * `measured` is the GPS fix (route frame). Returns the world-space shift to apply to the route root.
 * Small errors (inside GPS noise) are ignored; larger ones are corrected a little per fix.
 */
export function gpsCorrection(
  predicted: Vec2,
  measured: Vec2,
  accuracy: number,
  routeYaw: number,
  /** largest shift per fix (metres) — keep small in AR so the route doesn't visibly jump */
  maxStep = 2,
): Vec2 {
  const ex = measured.x - predicted.x;
  const ez = measured.z - predicted.z;
  const err = Math.hypot(ex, ez);
  if (accuracy > 25 || err < Math.max(3, accuracy * 0.6)) return { x: 0, z: 0 };
  const gain = Math.min(0.25, 0.15 * (8 / Math.max(accuracy, 4)));
  const step = Math.min(err * gain, maxStep) / err;
  // moving the user +e inside the route frame == moving the root -e in the world
  const w = rotateY({ x: ex * step, z: ez * step }, routeYaw);
  return { x: -w.x, z: -w.z };
}

/** Rotate the placement about a pivot (the camera) — used by the manual ⟲/⟳ alignment buttons. */
export function rotateAbout(p: RoutePlacement, pivot: Vec2, delta: number): RoutePlacement {
  const r = rotateY({ x: p.x - pivot.x, z: p.z - pivot.z }, delta);
  return { x: pivot.x + r.x, z: pivot.z + r.z, yaw: p.yaw + delta };
}

/** Compass heading (clockwise from north) of the direction that route-frame yaw `yaw` points to. */
export function routeYawToHeading(yaw: number): number {
  return -yaw;
}

/**
 * Heading auto-alignment from walking. `arDelta` is how far the user walked according to AR
 * tracking (converted into the route frame with the current placement); `gpsDelta` is the same walk
 * according to GPS. If the route placement's yaw is off by δ, the two directions differ by δ.
 * Returns δ (radians, add it to the placement yaw) or null when the walk is too short or the
 * disagreement is implausible (GPS noise).
 */
export function yawCorrectionFromWalk(
  arDelta: Vec2,
  gpsDelta: Vec2,
  minDistance = 12,
): number | null {
  const la = Math.hypot(arDelta.x, arDelta.z);
  const lg = Math.hypot(gpsDelta.x, gpsDelta.z);
  if (la < minDistance || lg < minDistance) return null;
  // both measure the same walk — wildly different lengths means one of them is wrong
  if (lg / la > 1.8 || la / lg > 1.8) return null;
  const yawA = Math.atan2(-arDelta.x, -arDelta.z);
  const yawG = Math.atan2(-gpsDelta.x, -gpsDelta.z);
  const delta = Math.atan2(Math.sin(yawA - yawG), Math.cos(yawA - yawG));
  return Math.abs(delta) > Math.PI / 3 ? null : delta;
}
