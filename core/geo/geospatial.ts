import type { RoutePlacement } from './geoAlign';

/** [x, y, z, w] */
export type Quaternion = [number, number, number, number];

const RAD = 180 / Math.PI;

/**
 * Compass heading (degrees clockwise from north, 0–360) of the camera's view direction, from an
 * ARCore Geospatial camera pose quaternion in the East-Up-South frame. Works at any phone tilt,
 * unlike the pose's own `heading`, which assumes the phone is held upright.
 */
export function headingFromEusQuaternion([x, y, z, w]: Quaternion): number {
  // rotate the camera's forward axis (0, 0, -1) by q
  const fx = -(2 * (x * z + w * y));
  const fz = -(1 - 2 * (x * x + y * y));
  const east = fx;
  const north = -fz;
  return (((Math.atan2(east, north) * RAD) % 360) + 360) % 360;
}

/** Shortest signed angle from a to b (radians, −π..π). */
export function angleDiff(a: number, b: number): number {
  return Math.atan2(Math.sin(b - a), Math.cos(b - a));
}

/**
 * Moves the route placement towards the Geospatial estimate by at most `maxStep` metres and
 * `maxYaw` radians, so a better fix glides the path into place instead of making it jump.
 */
export function blendPlacement(
  current: RoutePlacement,
  target: RoutePlacement,
  maxStep: number,
  maxYaw: number,
): RoutePlacement {
  const dx = target.x - current.x;
  const dz = target.z - current.z;
  const d = Math.hypot(dx, dz);
  const k = d > maxStep ? maxStep / d : 1;
  const dy = angleDiff(current.yaw, target.yaw);
  return {
    x: current.x + dx * k,
    z: current.z + dz * k,
    yaw: current.yaw + Math.max(-maxYaw, Math.min(maxYaw, dy)),
  };
}

export type GeoQuality = 'locating' | 'good';

/** Is a Geospatial pose precise enough to place the route? (95% accuracies from ARCore) */
export function geoQuality(horizontalAccuracy: number, yawAccuracy: number): GeoQuality {
  return horizontalAccuracy <= 6 && yawAccuracy <= 12 ? 'good' : 'locating';
}
