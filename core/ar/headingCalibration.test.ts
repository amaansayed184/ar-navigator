import { describe, expect, it } from 'vitest';

import { HeadingCalibrator, wrapAngle } from './headingCalibration';

const DEG = Math.PI / 180;

describe('wrapAngle', () => {
  it('wraps to −π..π', () => {
    expect(wrapAngle(190 * DEG) / DEG).toBeCloseTo(-170);
    expect(wrapAngle(-190 * DEG) / DEG).toBeCloseTo(170);
    expect(wrapAngle(20 * DEG) / DEG).toBeCloseTo(20);
  });
});

describe('HeadingCalibrator', () => {
  it('learns a 25° compass error from a steady walk (with hand wobble)', () => {
    const cal = new HeadingCalibrator();
    const route = 80 * DEG;
    for (let i = 0; i < 16; i++) {
      const wobble = Math.sin(i * 1.7) * 6 * DEG;
      cal.add(route + 25 * DEG + wobble, route, i * 250);
    }
    const est = cal.estimate(16 * 250)!;
    expect(est.northBearing / DEG).toBeCloseTo(25, 0);
  });

  it('handles the ±180° seam', () => {
    const cal = new HeadingCalibrator();
    for (let i = 0; i < 16; i++) cal.add(((i % 2 ? 179 : -179) + 0) * DEG, 0, i * 250);
    expect(Math.abs(cal.estimate(4000)!.northBearing / DEG)).toBeCloseTo(180, 0);
  });

  it('refuses when you are looking around (inconsistent samples)', () => {
    const cal = new HeadingCalibrator();
    for (let i = 0; i < 16; i++) cal.add((i % 2 ? 40 : -40) * DEG, 0, i * 250);
    expect(cal.estimate(4000)).toBeNull();
  });

  it('needs enough recent samples', () => {
    const cal = new HeadingCalibrator();
    for (let i = 0; i < 16; i++) cal.add(10 * DEG, 0, i * 250);
    expect(cal.estimate(4000)).not.toBeNull();
    expect(cal.estimate(20000)).toBeNull(); // window expired
  });
});
