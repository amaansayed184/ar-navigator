import { describe, expect, it } from 'vitest';

import { PoseFilter } from './poseFilter';

const DEG = Math.PI / 180;

describe('PoseFilter', () => {
  it('smooths noisy GPS, trusting accurate fixes more', () => {
    const f = new PoseFilter();
    f.updateFix({ x: 0, z: 0 }, 5, 0);
    const noisy = f.updateFix({ x: 10, z: 0 }, 20, 1000); // poor fix: small step
    expect(noisy.x).toBeLessThan(4);
    const good = f.updateFix({ x: 10, z: 0 }, 4, 2000); // accurate fix: full trust
    expect(good.x).toBeCloseTo(10);
  });

  it('uses the direction of travel while walking, even if the compass disagrees', () => {
    const f = new PoseFilter();
    f.updateCompass(90); // compass says east
    for (let i = 0; i <= 6; i++) f.updateFix({ x: 0, z: -1.4 * i }, 4, i * 1000); // walking north
    const h = f.heading(6000);
    expect(h.source).toBe('course');
    expect(h.yaw).toBeCloseTo(0, 1); // north
  });

  it('falls back to the smoothed compass when standing still', () => {
    const f = new PoseFilter();
    f.updateFix({ x: 0, z: 0 }, 4, 0);
    f.updateCompass(90);
    f.updateFix({ x: 0.3, z: 0.2 }, 4, 1000); // jitter, not walking
    const h = f.heading(1000);
    expect(h.source).toBe('compass');
    expect(h.yaw).toBeCloseTo(-90 * DEG); // east = yaw -90°
  });

  it('prefers the GPS course when the fix provides one at walking speed', () => {
    const f = new PoseFilter();
    f.updateFix({ x: 0, z: 0 }, 4, 0, 1.3, 180); // walking south
    // south: ±180° are the same direction
    expect(Math.cos(f.heading(0).yaw)).toBeCloseTo(-1);
  });
});
