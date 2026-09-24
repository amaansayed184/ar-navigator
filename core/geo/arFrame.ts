import type { Vec2 } from '../route/types';

import { rotateY, type RoutePlacement } from './geoAlign';

type Vec3 = [number, number, number];

/**
 * Horizontal heading (yaw, CCW from -z) of an AR camera from its forward/up vectors. When the phone
 * points at the floor the forward vector is nearly vertical, so the phone's top edge (up vector)
 * is blended in — same rule as the POC, so compass and AR headings agree.
 */
export function yawFromVectors(forward: Vec3, up: Vec3): number {
  const w = Math.max(0, -forward[1]);
  const x = forward[0] + up[0] * w;
  const z = forward[2] + up[2] * w;
  return Math.atan2(-x, -z);
}

/** Camera pose in the AR world → user pose in the route frame (inverse of the route placement). */
export function cameraToRoute(camera: Vec2, cameraYaw: number, placement: RoutePlacement) {
  const local = rotateY({ x: camera.x - placement.x, z: camera.z - placement.z }, -placement.yaw);
  return { x: local.x, z: local.z, yaw: cameraYaw - placement.yaw };
}

/** Route-frame point → AR world (for markers that live outside the route node). */
export function routeToWorld(p: Vec2, placement: RoutePlacement): Vec2 {
  const r = rotateY(p, placement.yaw);
  return { x: r.x + placement.x, z: r.z + placement.z };
}

export const RAD2DEG = 180 / Math.PI;
