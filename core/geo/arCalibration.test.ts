import { describe, expect, it } from 'vitest';

import { fitYawFromTracks, floorFromPlanes } from './arCalibration';
import { rotateY } from './geoAlign';

const DEG = Math.PI / 180;

describe('floorFromPlanes', () => {
  it('picks the large plane at floor height, ignoring tables and ceilings', () => {
    const cameraY = 0; // phone height
    const floor = floorFromPlanes(
      [
        { y: -0.4, area: 1 }, // table top, too high
        { y: 2.5, area: 20 }, // ceiling
        { y: -1.45, area: 12 }, // pavement
        { y: -1.5, area: 0.3 }, // small patch
      ],
      cameraY,
    );
    expect(floor).toBeCloseTo(-1.45);
  });
  it('returns null when nothing plausible was detected', () => {
    expect(floorFromPlanes([{ y: -0.2, area: 5 }], 0)).toBeNull();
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
