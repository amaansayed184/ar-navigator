import { describe, expect, it } from 'vitest';

import { RouteGeometry } from '../route/geometry';
import type { NavRoute, Vec2 } from '../route/types';
import { ARROW_STRIDE, arrowsAhead, nextTurn } from './pathArrows';

const route = (pts: Vec2[]): RouteGeometry =>
  new RouteGeometry({
    id: 't',
    destination: { id: 'd', name: 'D' },
    source: 'demo',
    points: pts.map((position, i) => ({ id: String(i), position })),
  } as NavRoute);

// 30 m north, then 20 m east (route frame: north = −z)
const L = route([
  { x: 0, z: 0 },
  { x: 0, z: -30 },
  { x: 20, z: -30 },
]);

describe('arrowsAhead', () => {
  it('places arrows at fixed spots ahead, pointing along the path', () => {
    const a = arrowsAhead(L, 0);
    expect(a.length / ARROW_STRIDE).toBe(10);
    // first arrow at 2.5 m, pointing north
    expect(a.slice(0, 4).map((v) => +v.toFixed(3))).toEqual([0, -2.5, 0, -1]);
    // the arrow at 30 m sits on the corner and leans into the right turn
    const all = arrowsAhead(L, 0, 20);
    const i = (30 / 2.5 - 1) * ARROW_STRIDE;
    expect(all[i + 1]).toBeCloseTo(-30);
    expect(all[i + 2]).toBeGreaterThan(0.5);
    expect(all[i + 3]).toBeLessThan(-0.5);
  });
  it('keeps arrows on the same spots as you walk (passed ones drop off)', () => {
    const a = arrowsAhead(L, 4);
    expect(a[1]).toBeCloseTo(-7.5); // 5 m is < 1.5 m ahead of 4 m → skipped
  });
  it('stops before the destination', () => {
    const a = arrowsAhead(L, 45);
    expect(a.length).toBe(4); // only the 47.5 m spot is < total − 1
  });
});

describe('nextTurn', () => {
  it('finds the corner and its side', () => {
    const t = nextTurn(L, 10)!;
    expect(t.distance).toBeCloseTo(20);
    expect(t.angle).toBeGreaterThan(0); // right
  });
  it('none after the last corner', () => {
    expect(nextTurn(L, 31)).toBeNull();
  });
});
