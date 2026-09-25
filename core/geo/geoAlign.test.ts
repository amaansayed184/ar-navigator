import { describe, expect, it } from 'vitest';
import { distanceMeters, fromLocal, routeFromLatLngs, simplify, toLocal } from '../route/geo';
import { NavigationEngine } from '../nav/navigationEngine';
import { computePlacement, gpsCorrection, rotateAbout, rotateY } from './geoAlign';

const DEG = Math.PI / 180;

describe('geo alignment', () => {
  it('puts the user GPS position on the camera and north where the compass says', () => {
    // camera at (2, 5) in AR, AR yaw 30°, compass says camera faces east (90°)
    const cam = { x: 2, z: 5 };
    const user = { x: 10, z: -20 }; // user in the route frame
    const p = computePlacement(cam, 30 * DEG, 90 * DEG, user);
    const world = rotateY(user, p.yaw);
    expect(p.x + world.x).toBeCloseTo(cam.x);
    expect(p.z + world.z).toBeCloseTo(cam.z);
    // camera yaw expressed in the route frame should be "east" = -90° (route yaw is CCW, north = -z)
    expect(30 * DEG - p.yaw).toBeCloseTo(-90 * DEG);
  });

  it('ignores GPS noise but corrects larger drift gradually', () => {
    expect(gpsCorrection({ x: 0, z: 0 }, { x: 2, z: 0 }, 5, 0)).toEqual({ x: 0, z: 0 });
    const c = gpsCorrection({ x: 0, z: 0 }, { x: 10, z: 0 }, 5, 0);
    expect(c.x).toBeLessThan(0); // root moves opposite to the user's correction
    expect(Math.abs(c.x)).toBeLessThanOrEqual(2);
  });

  it('rotating about the camera keeps the camera fixed', () => {
    const r = rotateAbout({ x: 5, z: 0, yaw: 0 }, { x: 5, z: 0 }, 0.3);
    expect(r).toMatchObject({ x: 5, z: 0 });
    expect(r.yaw).toBeCloseTo(0.3);
  });
});

describe('geo route building', () => {
  const o = { lat: 18.922, lng: 72.8347 };
  it('round-trips local metres', () => {
    const p = fromLocal({ x: 30, z: -40 }, o);
    expect(distanceMeters(o, p)).toBeCloseTo(50, 1);
    const back = toLocal(p, o);
    expect(back.x).toBeCloseTo(30, 3);
  });
  it('simplifies a wiggly line into its corners', () => {
    const pts = [
      { x: 0, z: 0 },
      { x: 0.3, z: -5 },
      { x: -0.2, z: -10 },
      { x: 0, z: -20 },
      { x: 10, z: -20.4 },
      { x: 20, z: -20 },
    ];
    expect(simplify(pts, 1.5)).toHaveLength(3);
  });
  it('appends an off-path destination and uses street-scale thresholds', () => {
    const coords = [o, fromLocal({ x: 0, z: -60 }, o), fromLocal({ x: 40, z: -60 }, o)];
    const dest = fromLocal({ x: 40, z: -70 }, o);
    const route = routeFromLatLngs({ id: 'd', name: 'Cafe' }, coords, { destinationLatLng: dest });
    expect(route.points).toHaveLength(4);
    expect(route.geoOrigin).toEqual(o);
    const user = fromLocal({ x: -6, z: 2 }, o);
    const fromUser = routeFromLatLngs({ id: 'd', name: 'Cafe' }, coords, {
      destinationLatLng: dest,
      startLatLng: user,
    });
    expect(fromUser.geoOrigin).toEqual(user);
    expect(fromUser.points).toHaveLength(5);
    const e = new NavigationEngine(route);
    expect(e.options.arrivalRadius).toBe(12);
    const s = e.update({ position: { x: 0, z: -10 }, heading: 0 });
    expect(s.instruction.then).toBe('Then turn right');
  });
});
