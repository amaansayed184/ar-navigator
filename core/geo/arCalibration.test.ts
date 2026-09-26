import { describe, expect, it } from 'vitest';

import { fitYawFromTracks, groundFromHits } from './arCalibration';
import { rotateY } from './geoAlign';

const DEG = Math.PI / 180;

describe('groundFromHits', () => {
  it('prefers planes at floor height, ignoring table tops and ceilings', () => {
    const floor = groundFromHits(
      [
        { y: -0.3, plane: true }, // table top, too high
        { y: 2.5, plane: true }, // ceiling
        { y: -1.45, plane: true }, // pavement
        { y: -1.1, plane: false }, // stray feature point
      ],
      0,
    );
    expect(floor).toBeCloseTo(-1.45);
  });
  it('uses the median feature point when no plane is known yet', () => {
    const hits = [-1.38, -1.42, -0.9, -1.4, -2.0].map((y) => ({ y, plane: false }));
    expect(groundFromHits(hits, 0)).toBeCloseTo(-1.4);
  });
  it('returns null when nothing plausible was hit', () => {
    expect(groundFromHits([{ y: -0.2, plane: true }], 0)).toBeNull();
  });
});

describe('fitYawFromTracks', () => {
  // a real walk: 20 m north then 8 m east (route frame: north = -z)
  const walk = [...Array(21).keys()]
    .map((i) => ({ x: 0, z: -i }))
    .concat([...Array(8).keys()].map((i) => ({ x: i + 1, z: -20 })));

  it('recovers a 40° placement error from a noisy GPS walk', () => {
    const err = 40 * DEG;
    // what AR shows when the placement yaw is off by `err`
    const ar = walk.map((p) => rotateY(p, err));
    // GPS: truth + ±3 m noise (deterministic pseudo-random)
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 6;
    const gps = walk.map((p) => ({ x: p.x + rnd(), z: p.z + rnd() }));
    const fit = fitYawFromTracks(ar, gps)!;
    expect(fit).not.toBeNull();
    expect(Math.abs(fit.delta - err) / DEG).toBeLessThan(8);
    expect(fit.rms).toBeLessThan(4);
  });

  it('refuses to guess from a short walk', () => {
    expect(fitYawFromTracks(walk.slice(0, 4), walk.slice(0, 4))).toBeNull();
  });
});
