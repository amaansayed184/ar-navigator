import { describe, expect, it } from 'vitest';

import {
  cameraHeading,
  cameraPitchDown,
  focalFromFov,
  projectPoint,
  worldToDevice,
  type SensorQuaternion,
} from './projection';

const DEG = Math.PI / 180;

/**
 * Builds the Reanimated sensor quaternion for a phone held upright in portrait, camera looking
 * along compass `heading`, tilted `down` degrees below the horizon.
 */
function phone(headingDeg: number, downDeg = 0): SensorQuaternion {
  // Android device→ENU rotation: first stand the phone up (+90° about east, camera → north),
  // tilt the camera down (−down about the device x axis), then turn to the heading
  // (−heading about up, clockwise).
  const mul = (a: number[], b: number[]) => [
    a[0]! * b[0]! - a[1]! * b[1]! - a[2]! * b[2]! - a[3]! * b[3]!,
    a[0]! * b[1]! + a[1]! * b[0]! + a[2]! * b[3]! - a[3]! * b[2]!,
    a[0]! * b[2]! - a[1]! * b[3]! + a[2]! * b[0]! + a[3]! * b[1]!,
    a[0]! * b[3]! + a[1]! * b[2]! - a[2]! * b[1]! + a[3]! * b[0]!,
  ];
  const axis = (ax: number[], deg: number) => {
    const h = (deg * DEG) / 2;
    return [Math.cos(h), ax[0]! * Math.sin(h), ax[1]! * Math.sin(h), ax[2]! * Math.sin(h)];
  };
  const q = mul(axis([0, 0, 1], -headingDeg), mul(axis([1, 0, 0], 90), axis([1, 0, 0], -downDeg))); // [w, x, y, z] Android
  // Reanimated reorders: qx = x, qy = z, qz = −y
  return { qw: q[0]!, qx: q[1]!, qy: q[3]!, qz: -q[2]! };
}

const screen = { width: 400, height: 800, focal: focalFromFov(800, 60) };

describe('worldToDevice', () => {
  it('phone upright facing north: north is straight into the screen', () => {
    const [x, y, z] = worldToDevice(phone(0), 0, 10, 0);
    expect(x).toBeCloseTo(0);
    expect(y).toBeCloseTo(0);
    expect(z).toBeCloseTo(-10);
  });
});

describe('projectPoint', () => {
  it('a point 10 m ahead at eye level is at the screen centre', () => {
    const p = projectPoint(phone(0), screen, 0, -10, 1.4, 1.4, 0)!;
    expect(p[0]).toBeCloseTo(200);
    expect(p[1]).toBeCloseTo(400);
    expect(p[2]).toBeCloseTo(10);
  });
  it('the ground ahead is below the centre, closer ground lower', () => {
    const far = projectPoint(phone(0), screen, 0, -20, 0, 1.4, 0)!;
    const near = projectPoint(phone(0), screen, 0, -5, 0, 1.4, 0)!;
    expect(far[1]).toBeGreaterThan(400);
    expect(near[1]).toBeGreaterThan(far[1]);
  });
  it('a point to the east appears on the right when facing north', () => {
    const p = projectPoint(phone(0), screen, 3, -10, 1.4, 1.4, 0)!;
    expect(p[0]).toBeGreaterThan(200);
  });
  it('facing east, an east point is centred and a north one is off to the left', () => {
    const east = projectPoint(phone(90), screen, 10, 0, 1.4, 1.4, 0)!;
    expect(east[0]).toBeCloseTo(200);
    const north = projectPoint(phone(90), screen, 0.1, -3, 1.4, 1.4, 0);
    expect(north === null || north[0] < 0).toBe(true);
  });
  it('points behind the camera are hidden', () => {
    expect(projectPoint(phone(0), screen, 0, 10, 0, 1.4, 0)).toBeNull();
  });
  it('tilting the phone down moves the ground up the screen', () => {
    const level = projectPoint(phone(0), screen, 0, -5, 0, 1.4, 0)!;
    const tilted = projectPoint(phone(0, 20), screen, 0, -5, 0, 1.4, 0)!;
    expect(tilted[1]).toBeLessThan(level[1]);
  });
  it('northBearing rotates true-north directions into the sensor frame', () => {
    // true north lies at 10° in the sensor frame; the phone faces 10° → a true-north point is centred
    const p = projectPoint(phone(10), screen, 0, -10, 1.4, 1.4, 10 * DEG)!;
    expect(p[0]).toBeCloseTo(200, 0);
  });
});

describe('cameraHeading / cameraPitchDown', () => {
  it('reads the heading and tilt back', () => {
    expect(cameraHeading(phone(0)) / DEG).toBeCloseTo(0);
    expect(cameraHeading(phone(90)) / DEG).toBeCloseTo(90);
    expect(cameraHeading(phone(-135, 25)) / DEG).toBeCloseTo(-135);
    expect(cameraPitchDown(phone(40, 25)) / DEG).toBeCloseTo(25);
    expect(cameraPitchDown(phone(40, 0)) / DEG).toBeCloseTo(0);
  });
});
