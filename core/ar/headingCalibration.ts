/**
 * Learns the compass error while you walk the route with the phone pointed ahead — the same idea
 * Google's Live View uses before its camera fix: the direction you walk along a straight stretch
 * of the route is known exactly, so (camera heading − route bearing) measures where true north
 * lies in the sensor's frame. Phone compasses in streets are often 10–30° off; this removes that.
 */

const TWO_PI = Math.PI * 2;

/** wrap to −π..π */
export function wrapAngle(a: number): number {
  return a - TWO_PI * Math.floor((a + Math.PI) / TWO_PI);
}

export interface HeadingEstimate {
  /** where true north lies in the sensor frame (radians) */
  northBearing: number;
  /** circular standard deviation of the samples (radians) */
  spread: number;
  count: number;
}

export class HeadingCalibrator {
  private samples: { v: number; t: number }[] = [];

  constructor(
    private readonly windowMs = 6000,
    private readonly minSamples = 12,
    private readonly maxSpread = (12 * Math.PI) / 180,
  ) {}

  /**
   * One observation while walking on a straight stretch of the route.
   * @param cameraHeading sensor-frame heading of the camera (radians)
   * @param routeBearing true bearing of the route where you are (radians)
   */
  add(cameraHeading: number, routeBearing: number, now: number): void {
    this.samples.push({ v: wrapAngle(cameraHeading - routeBearing), t: now });
    this.prune(now);
  }

  /** Drop samples (e.g. you stopped, turned or left the route). */
  reset(): void {
    this.samples = [];
  }

  /** Consistent estimate over the recent window, or null if there isn't one yet. */
  estimate(now: number): HeadingEstimate | null {
    this.prune(now);
    const n = this.samples.length;
    if (n < this.minSamples) return null;
    let c = 0;
    let s = 0;
    for (const { v } of this.samples) {
      c += Math.cos(v);
      s += Math.sin(v);
    }
    const r = Math.sqrt(c * c + s * s) / n;
    const spread = Math.sqrt(-2 * Math.log(Math.max(r, 1e-9)));
    if (spread > this.maxSpread) return null;
    return { northBearing: Math.atan2(s, c), spread, count: n };
  }

  private prune(now: number) {
    while (this.samples.length && now - this.samples[0]!.t > this.windowMs) this.samples.shift();
  }
}
