/**
 * Camera-overlay AR maths (no ARCore): the phone's orientation turns route points into screen
 * positions. Every function is a worklet so it can run on the UI thread each frame (Reanimated) —
 * the JS thread is never involved in drawing.
 *
 * Frames:
 *  - route frame (the app's usual one): x = east, z = −north, metres;
 *  - ENU world: e = east, n = north, u = up (Android's sensor world frame, magnetic north);
 *  - device: x = right, y = up along the screen, z = out of the screen (the back camera looks −z).
 *
 * The orientation is kept as the three world axes expressed in device coordinates — both sensor
 * sources below produce that directly, and projecting is then three dot products.
 */

/** World east / north / up unit vectors in device coordinates. */
export interface Orientation {
  ex: number;
  ey: number;
  ez: number;
  nx: number;
  ny: number;
  nz: number;
  ux: number;
  uy: number;
  uz: number;
}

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

export const LEVEL: Orientation = {
  ex: 1,
  ey: 0,
  ez: 0,
  nx: 0,
  ny: 0,
  nz: -1,
  ux: 0,
  uy: 1,
  uz: 0,
};

/** Focal length in px for a vertical field of view (degrees) filling `height`. */
export function focalFromFov(height: number, verticalFovDeg: number): number {
  'worklet';
  return height / 2 / Math.tan((verticalFovDeg * Math.PI) / 360);
}

/**
 * From the rotation-vector sensor (gyroscope-fused; best when the phone has it). Reanimated gives
 * Android's quaternion as (qx, qy, qz) = (x, z, −y); undo that, then the rows of the rotation
 * matrix (device → world) are the world axes in device coordinates.
 */
export function orientationFromQuaternion(q: SensorQuaternion): Orientation {
  'worklet';
  const w = q.qw;
  const x = q.qx;
  const y = -q.qz;
  const z = q.qy;
  return {
    ex: 1 - 2 * (y * y + z * z),
    ey: 2 * (x * y - w * z),
    ez: 2 * (x * z + w * y),
    nx: 2 * (x * y + w * z),
    ny: 1 - 2 * (x * x + z * z),
    nz: 2 * (y * z - w * x),
    ux: 2 * (x * z - w * y),
    uy: 2 * (y * z + w * x),
    uz: 1 - 2 * (x * x + y * y),
  };
}

/**
 * From gravity + magnetic field (every phone has these; used when there's no rotation-vector
 * sensor). `up` = the up direction in device coordinates, `mag` = the magnetic field vector.
 * Same construction as Android's SensorManager.getRotationMatrix. Null if degenerate.
 */
export function orientationFromGravityMag(
  upX: number,
  upY: number,
  upZ: number,
  mx: number,
  my: number,
  mz: number,
): Orientation | null {
  'worklet';
  const ul = Math.sqrt(upX * upX + upY * upY + upZ * upZ);
  if (ul < 1e-6) return null;
  const ux = upX / ul;
  const uy = upY / ul;
  const uz = upZ / ul;
  // east = mag × up
  let ex = my * uz - mz * uy;
  let ey = mz * ux - mx * uz;
  let ez = mx * uy - my * ux;
  const el = Math.sqrt(ex * ex + ey * ey + ez * ez);
  if (el < 1e-6) return null;
  ex /= el;
  ey /= el;
  ez /= el;
  // north = up × east
  return {
    ex,
    ey,
    ez,
    nx: uy * ez - uz * ey,
    ny: uz * ex - ux * ez,
    nz: ux * ey - uy * ex,
    ux,
    uy,
    uz,
  };
}

/** World (ENU) vector → device coordinates. */
export function worldToDevice(
  o: Orientation,
  e: number,
  n: number,
  u: number,
): [number, number, number] {
  'worklet';
  return [
    e * o.ex + n * o.nx + u * o.ux,
    e * o.ey + n * o.ny + u * o.uy,
    e * o.ez + n * o.nz + u * o.uz,
  ];
}

/**
 * Route-frame offset from the user (dx east, dz = −north) and height above the ground → screen px.
 * `northBearing` (radians, clockwise) is where TRUE north lies in the sensor's frame:
 * −declination plus the learned / manual compass correction. Null when behind the camera.
 */
export function projectPoint(
  o: Orientation,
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
  const d = worldToDevice(o, e, n, height - eyeHeight);
  const depth = -d[2];
  if (depth < 0.3) return null;
  return [s.width / 2 + (s.focal * d[0]) / depth, s.height / 2 - (s.focal * d[1]) / depth, depth];
}

/** Compass heading (radians, clockwise from the sensor's north) the back camera looks along. */
export function cameraHeading(o: Orientation): number {
  'worklet';
  // camera direction = device −z; its east / north components
  return Math.atan2(-o.ez, -o.nz);
}

/** How far the camera looks below the horizon (radians, positive = tilted down). */
export function cameraPitchDown(o: Orientation): number {
  'worklet';
  return Math.asin(Math.max(-1, Math.min(1, o.uz)));
}
