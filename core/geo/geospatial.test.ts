import { describe, expect, it } from 'vitest';

import { angleDiff, blendPlacement, geoQuality, headingFromEusQuaternion } from './geospatial';

const DEG = Math.PI / 180;
/** quaternion for a rotation of `deg` about the Up axis (counter-clockwise seen from above) */
const aboutUp = (deg: number): [number, number, number, number] => [
  0,
  Math.sin((deg * DEG) / 2),
  0,
  Math.cos((deg * DEG) / 2),
];

describe('headingFromEusQuaternion', () => {
  it('identity looks north', () => {
    expect(headingFromEusQuaternion([0, 0, 0, 1])).toBeCloseTo(0);
  });
  it('turning left 90° looks west, right 90° looks east', () => {
    expect(headingFromEusQuaternion(aboutUp(90))).toBeCloseTo(270);
    expect(headingFromEusQuaternion(aboutUp(-90))).toBeCloseTo(90);
  });
  it('ignores tilting the phone down', () => {
    // look east, then pitch 40° down (about the camera's x axis)
    const [ax, ay, az, aw] = aboutUp(-90);
    const p = 40 * DEG;
    const [bx, by, bz, bw] = [-Math.sin(p / 2), 0, 0, Math.cos(p / 2)];
    const q: [number, number, number, number] = [
      aw * bx + ax * bw + ay * bz - az * by,
      aw * by - ax * bz + ay * bw + az * bx,
      aw * bz + ax * by - ay * bx + az * bw,
      aw * bw - ax * bx - ay * by - az * bz,
    ];
    expect(headingFromEusQuaternion(q)).toBeCloseTo(90);
  });
});

describe('blendPlacement', () => {
  it('limits the step and turns the short way round', () => {
    const next = blendPlacement(
      { x: 0, z: 0, yaw: 179 * DEG },
      { x: 10, z: 0, yaw: -179 * DEG },
      0.5,
      1 * DEG,
    );
    expect(next.x).toBeCloseTo(0.5);
    expect(angleDiff(179 * DEG, next.yaw) / DEG).toBeCloseTo(1);
  });
  it('lands exactly on a close target', () => {
    expect(blendPlacement({ x: 0, z: 0, yaw: 0 }, { x: 0.1, z: 0, yaw: 0.001 }, 0.5, 0.1)).toEqual({
      x: 0.1,
      z: 0,
      yaw: 0.001,
    });
  });
});

describe('geoQuality', () => {
  it('needs both a good position and a good heading', () => {
    expect(geoQuality(3, 5)).toBe('good');
    expect(geoQuality(3, 30)).toBe('locating');
    expect(geoQuality(20, 5)).toBe('locating');
  });
});
