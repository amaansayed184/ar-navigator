/**
 * Camera-overlay AR maths (no ARCore): the phone's orientation from the rotation-vector sensor
 * turns route points into screen positions. Every function is a worklet so it can run on the UI
 * thread each frame (Reanimated) — the JS thread is never involved in drawing.
 *
 * Frames:
 *  - route frame (the app's usual one): x = east, z = −north, metres;
 *  - ENU world: e = east, n = north, u = up (Android's rotation-vector world frame);
 *  - device: x = right, y = up along the screen, z = out of the screen (the back camera looks −z).
 */

/** Reanimated's ROTATION sensor quaternion (Android values re-ordered by Reanimated). */
export interface SensorQuaternion {
  qx: number;
  qy: number;
  qz: number;
  qw: number;
}

export interface Screen {
  width: number;
  height: number;
  /** focal length in px */
  focal: number;
}

/** Focal length in px for a vertical field of view (degrees) filling `height`. */
export function focalFromFov(height: number, verticalFovDeg: number): number {
  'worklet';
  return height / 2 / Math.tan((verticalFovDeg * Math.PI) / 360);
}

/**
 * World (ENU) vector → device coordinates. Reanimated gives Android's quaternion as
 * (qx, qy, qz) = (x, z, −y); undo that, then rotate by the inverse (device → world is q).
 */
export function worldToDevice(
  q: SensorQuaternion,
  e: number,
  n: number,
  u: number,
): [number, number, number] {
  'worklet';
  const w = q.qw;
  // inverse rotation = conjugate: negate the vector part
  const x = -q.qx;
  const y = q.qz;
  const z = -q.qy;
  // v' = v + w·t + cross(q, t), t = 2·cross(q, v)
  const tx = 2 * (y * u - z * n);
  const ty = 2 * (z * e - x * u);
  const tz = 2 * (x * n - y * e);
  return [
    e + w * tx + (y * tz - z * ty),
    n + w * ty + (z * tx - x * tz),
    u + w * tz + (x * ty - y * tx),
  ];
}

/**
 * Route-frame offset from the user (dx east, dz = −north) and height above the ground → screen px.
 * `northBearing` (radians, clockwise) is where TRUE north lies in the sensor's (magnetic) frame:
 * −declination, plus any manual nudge. Returns null when the point is behind the camera.
 */
export function projectPoint(
  q: SensorQuaternion,
  s: Screen,
  dx: number,
  dz: number,
  height: number,
  eyeHeight: number,
  northBearing: number,
): [number, number, number] | null {
  'worklet';
  const e0 = dx;
  const n0 = -dz;
  // turn the bearing θ of the offset into θ + northBearing
  const c = Math.cos(northBearing);
  const sn = Math.sin(northBearing);
  const e = e0 * c + n0 * sn;
  const n = n0 * c - e0 * sn;
  const d = worldToDevice(q, e, n, height - eyeHeight);
  const depth = -d[2];
  if (depth < 0.3) return null;
  return [s.width / 2 + (s.focal * d[0]) / depth, s.height / 2 - (s.focal * d[1]) / depth, depth];
}

/** Compass heading (radians, clockwise from magnetic north) the back camera looks along. */
export function cameraHeading(q: SensorQuaternion): number {
  'worklet';
  // device −z in world: rotate (0, 0, −1) by q (device → world)
  const w = q.qw;
  const x = q.qx;
  const y = -q.qz;
  const z = q.qy;
  const e = -(2 * (x * z + w * y));
  const n = -(2 * (y * z - w * x));
  return Math.atan2(e, n);
}

/** How far the camera looks below the horizon (radians, positive = tilted down). */
export function cameraPitchDown(q: SensorQuaternion): number {
  'worklet';
  const w = q.qw;
  const x = q.qx;
  const y = -q.qz;
  // up-component of the camera direction (device −z in world)
  const u = -(1 - 2 * (x * x + y * y));
  return -Math.asin(Math.max(-1, Math.min(1, u)));
}
