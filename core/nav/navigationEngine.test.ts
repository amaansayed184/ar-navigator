import { describe, expect, it } from 'vitest';
import { DEMO_ROUTES } from '../route/demoRoutes';
import type { UserPose } from '../route/types';
import { NavigationEngine, classifyTurn, relativeBearing, sideOf } from './navigationEngine';

const route = DEMO_ROUTES[0]!.route; // 0,0 → 0,-5 → 4,-5 → 4,-9 → 7,-9 (16 m)
const facing = (x: number, z: number, heading = 0): UserPose => ({ position: { x, z }, heading });
const DEG = Math.PI / 180;

describe('NavigationEngine on the demo route', () => {
  it('starts with continue-forward and full distance', () => {
    const e = new NavigationEngine(route);
    const s = e.update(facing(0, 0));
    expect(s.totalMeters).toBeCloseTo(16);
    expect(s.remainingMeters).toBeCloseTo(16);
    expect(s.waypointNumber).toBe(1);
    expect(s.waypointCount).toBe(4);
    expect(s.instruction.maneuver).toBe('continue');
    expect(s.instruction.then).toBe('Then turn right');
    expect(s.arrived).toBe(false);
  });

  it('announces the right turn when close to it', () => {
    const e = new NavigationEngine(route);
    const s = e.update(facing(0, -3));
    expect(s.instruction.maneuver).toBe('turn-right');
    expect(s.instruction.distanceMeters).toBeCloseTo(2);
    expect(s.remainingMeters).toBeCloseTo(13);
  });

  it('progresses through waypoints, left then right, then destination', () => {
    const e = new NavigationEngine(route);
    e.update(facing(0, -3));
    const atTurn = e.update(facing(0.3, -5, -90 * DEG)); // just past waypoint-1, now facing +x
    expect(atTurn.waypointReached?.id).toBe('waypoint-1');
    expect(atTurn.waypointNumber).toBe(2);
    expect(atTurn.instruction.maneuver).toBe('turn-left');

    const seg3 = e.update(facing(4, -6.5));
    expect(seg3.segmentIndex).toBe(2);
    expect(seg3.instruction.maneuver).toBe('turn-right');

    const last = e.update(facing(5, -9, -90 * DEG));
    expect(last.instruction.maneuver).toBe('arrive');
    expect(last.instruction.text).toBe('Destination ahead');
    expect(last.destinationSide).toBe('ahead');
    expect(last.remainingMeters).toBeCloseTo(2);

    const done = e.update(facing(6.8, -9, -90 * DEG));
    expect(done.arrived).toBe(true);
    expect(done.instruction.text).toBe('Destination reached');
    expect(e.isDestinationReached()).toBe(true);
    expect(e.getRouteProgress()).toBe(1);
  });

  it('does not skip ahead when a later segment happens to be closer', () => {
    const e = new NavigationEngine(route);
    // (4,-8.9) is on the last segments, but from segment 0 the search window only reaches segment 2.
    const s = e.update(facing(4, -8.9));
    expect(s.segmentIndex).toBeLessThanOrEqual(2);
  });

  it('asks the user to head to the start before they reach the route', () => {
    const e = new NavigationEngine(route);
    const s = e.update(facing(0, 3.5));
    expect(s.offRoute).toBe(false);
    expect(s.instruction.maneuver).toBe('to-start');
    expect(s.instruction.distanceMeters).toBeCloseTo(3.5);
    expect(e.update(facing(0, 1)).instruction.maneuver).toBe('continue');
  });

  it('flags off-route and asks to rejoin', () => {
    const e = new NavigationEngine(route);
    e.update(facing(0, -1));
    const s = e.update(facing(-4, -2));
    expect(s.offRoute).toBe(true);
    expect(s.instruction.maneuver).toBe('rejoin');
  });

  it('reset() returns to the start state', () => {
    const e = new NavigationEngine(route);
    e.update(facing(0, -3));
    e.update(facing(1, -5));
    e.reset();
    const s = e.update(facing(0, 0));
    expect(s.segmentIndex).toBe(0);
    expect(s.arrived).toBe(false);
  });
});

describe('destination direction', () => {
  it('reports ahead / right / left / behind relative to heading', () => {
    const dest = { x: 0, z: -10 };
    expect(sideOf(relativeBearing(facing(0, 0, 0), dest))).toBe('ahead');
    expect(sideOf(relativeBearing(facing(0, 0, 90 * DEG), dest))).toBe('right'); // facing -x (left)
    expect(sideOf(relativeBearing(facing(0, 0, -90 * DEG), dest))).toBe('left'); // facing +x (right)
    expect(sideOf(relativeBearing(facing(0, 0, 180 * DEG), dest))).toBe('behind');
    expect(relativeBearing(facing(0, 0, 0), { x: 5, z: -5 })).toBeCloseTo(45 * DEG);
  });

  it('classifies turn angles', () => {
    expect(classifyTurn(5 * DEG)).toBe('continue');
    expect(classifyTurn(30 * DEG)).toBe('slight-right');
    expect(classifyTurn(-90 * DEG)).toBe('turn-left');
    expect(classifyTurn(170 * DEG)).toBe('u-turn');
  });
});
