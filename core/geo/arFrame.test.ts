import { describe, expect, it } from 'vitest';

import { cameraToRoute, routeToWorld, yawFromVectors } from './arFrame';
import { computePlacement, rotateAbout, yawCorrectionFromWalk } from './geoAlign';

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

  it('auto-aligns the route yaw from a walk (AR direction vs GPS direction)', () => {
    const user = { x: 0, z: 0 };
    const cam = { x: 0, z: 0 };
    const trueYaw = 30 * DEG;
    const wrong = computePlacement(cam, trueYaw, 20 * DEG, user); // compass 20° off
    const right = computePlacement(cam, trueYaw, 0, user);
    // the user walks 20 m straight "north" in reality (route frame -z)
    const walkRoute = { x: 0, z: -20 };
    // AR world displacement of that walk (from the correct placement)…
    const world = routeToWorld(walkRoute, right);
    const worldDelta = { x: world.x - right.x, z: world.z - right.z };
    // …read back through the wrong placement:
    const arDelta = cameraToRoute(
      { x: wrong.x + worldDelta.x, z: wrong.z + worldDelta.z },
      0,
      wrong,
    );
    const origin = cameraToRoute({ x: wrong.x, z: wrong.z }, 0, wrong);
    const delta = yawCorrectionFromWalk(
      { x: arDelta.x - origin.x, z: arDelta.z - origin.z },
      walkRoute,
    );
    expect(delta).not.toBeNull();
    const fixed = rotateAbout(wrong, cam, delta!);
    expect(Math.cos(fixed.yaw - right.yaw)).toBeCloseTo(1, 5);
  });

  it('ignores short or implausible walks', () => {
    expect(yawCorrectionFromWalk({ x: 0, z: -5 }, { x: 0, z: -5 })).toBeNull();
    expect(yawCorrectionFromWalk({ x: 0, z: -20 }, { x: 0, z: 20 })).toBeNull(); // 180° off = noise
  });
});
