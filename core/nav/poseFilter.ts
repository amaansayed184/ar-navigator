import type { Vec2 } from '../route/types';

export type FusedHeadingSource = 'course' | 'compass' | 'none';

const DEG = Math.PI / 180;
const WALKING_SPEED = 0.7; // m/s — below this GPS course is noise
const COURSE_BASELINE = 4; // metres of travel needed to trust a direction of travel
const COURSE_MAX_AGE_MS = 5000;

function wrap(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

/**
 * Turns raw phone sensors into a steady pose (route frame, yaw CCW from north = -z):
 *  - GPS positions are smoothed, trusting accurate fixes more;
 *  - direction of travel (from GPS movement, or the GPS course) is used while walking —
 *    far steadier than a phone compass, which also misbehaves when the phone is held upright;
 *  - the compass (circularly smoothed) is used when standing still.
 */
export class PoseFilter {
  private pos: Vec2 | null = null;
  private anchor: { p: Vec2; t: number } | null = null;
  private course: { yaw: number; t: number } | null = null;
  private speed = 0;
  private speedT = 0;
  private compassSin = 0;
  private compassCos = 0;
  private compassSet = false;

  /** GPS fix already converted to the route frame. `gpsCourseDeg`/`gpsSpeed` are the fix's own values (may be null). */
  updateFix(
    p: Vec2,
    accuracy: number,
    t: number,
    gpsSpeed?: number | null,
    gpsCourseDeg?: number | null,
  ): Vec2 {
    const alpha = Math.min(1, Math.max(0.25, 4 / Math.max(accuracy, 4)));
    this.pos = this.pos
      ? { x: this.pos.x + (p.x - this.pos.x) * alpha, z: this.pos.z + (p.z - this.pos.z) * alpha }
      : { ...p };

    if (gpsSpeed != null && gpsSpeed >= 0) {
      this.speed = gpsSpeed;
      this.speedT = t;
    }
    if (gpsCourseDeg != null && gpsCourseDeg >= 0 && (gpsSpeed ?? 0) >= WALKING_SPEED) {
      this.course = { yaw: wrap(-gpsCourseDeg * DEG), t };
    }

    // direction of travel from our own (smoothed) track
    if (!this.anchor) this.anchor = { p: { ...this.pos }, t };
    const dx = this.pos.x - this.anchor.p.x;
    const dz = this.pos.z - this.anchor.p.z;
    const moved = Math.hypot(dx, dz);
    if (moved >= COURSE_BASELINE) {
      const dt = Math.max(0.001, (t - this.anchor.t) / 1000);
      if (gpsSpeed == null || gpsSpeed < 0) {
        this.speed = moved / dt;
        this.speedT = t;
      }
      if (moved / dt >= WALKING_SPEED * 0.6) this.course = { yaw: Math.atan2(-dx, -dz), t };
      this.anchor = { p: { ...this.pos }, t };
    } else if (t - this.anchor.t > COURSE_MAX_AGE_MS) {
      // standing around: restart the baseline so an old point doesn't skew the next direction
      this.anchor = { p: { ...this.pos }, t };
    }
    return this.pos;
  }

  updateCompass(headingDeg: number): void {
    const a = -headingDeg * DEG;
    const k = this.compassSet ? 0.2 : 1;
    this.compassSin = this.compassSin * (1 - k) + Math.sin(a) * k;
    this.compassCos = this.compassCos * (1 - k) + Math.cos(a) * k;
    this.compassSet = true;
  }

  isWalking(t: number): boolean {
    return this.speed >= WALKING_SPEED && t - this.speedT < COURSE_MAX_AGE_MS;
  }

  heading(t: number): { yaw: number; source: FusedHeadingSource } {
    const freshCourse = this.course && t - this.course.t < COURSE_MAX_AGE_MS ? this.course : null;
    if (freshCourse && this.isWalking(t)) return { yaw: freshCourse.yaw, source: 'course' };
    if (this.compassSet)
      return { yaw: Math.atan2(this.compassSin, this.compassCos), source: 'compass' };
    if (this.course) return { yaw: this.course.yaw, source: 'course' };
    return { yaw: 0, source: 'none' };
  }

  get position(): Vec2 | null {
    return this.pos;
  }

  reset(): void {
    this.pos = null;
    this.anchor = null;
    this.course = null;
    this.speed = 0;
    this.compassSet = false;
  }
}
