import { describe, expect, it } from 'vitest';

import { cameraToRoute, routeToWorld, yawFromVectors } from './arFrame';
import { computePlacement } from './geoAlign';

const DEG = Math.PI / 180;

describe('AR frame conversions', () => {
  it('reads yaw from the camera forward vector', () => {
    expect(yawFromVectors([0, 0, -1], [0, 1, 0])).toBeCloseTo(0);
    expect(yawFromVectors([-1, 0, 0], [0, 1, 0])).toBeCloseTo(90 * DEG); // facing -x = turned left
  });

  it('uses the phone top edge when pointing at the floor', () => {
    // looking straight down, top of the phone pointing towards +x (turned right)
    expect(yawFromVectors([0, -1, 0], [1, 0, 0])).toBeCloseTo(-90 * DEG);
  });

  it('round-trips a placement: the user GPS point maps back onto the camera', () => {
    const cam = { x: 3, z: -2 };
    const user = { x: 40, z: -75 }; // user position in the route frame (from GPS)
    const placement = computePlacement(cam, 20 * DEG, 135 * DEG, user);
    const pose = cameraToRoute(cam, 20 * DEG, placement);
    expect(pose.x).toBeCloseTo(user.x);
    expect(pose.z).toBeCloseTo(user.z);
    // compass says 135° (south-east) → route yaw -135°
    expect(pose.yaw).toBeCloseTo(-135 * DEG);
    const back = routeToWorld(user, placement);
    expect(back.x).toBeCloseTo(cam.x);
    expect(back.z).toBeCloseTo(cam.z);
  });
});
