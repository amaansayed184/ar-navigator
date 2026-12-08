import { Canvas, Path, Skia, type SkPath } from '@shopify/react-native-skia';
import {
  IconArrowUp,
  IconCornerUpLeft,
  IconCornerUpRight,
  IconMapPinFilled,
} from '@tabler/icons-react-native';
import { memo, useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  SensorType,
  useAnimatedReaction,
  useAnimatedSensor,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { ARROW_STRIDE, type NextTurn } from '@/core/ar/pathArrows';
import {
  cameraHeading,
  cameraPitchDown,
  focalFromFov,
  LEVEL,
  orientationFromGravityMag,
  orientationFromQuaternion,
  projectPoint,
  type Orientation,
  type Screen,
  type SensorQuaternion,
} from '@/core/ar/projection';

/*
 * Why this is smooth: everything that moves each frame runs on the UI thread.
 *  - the phone's orientation comes from Reanimated sensors on the UI thread: the gyroscope-fused
 *    rotation vector when the phone has one, otherwise gravity + magnetometer (smoothed);
 *  - the arrows are re-projected and drawn by Skia from shared values — no React render per frame;
 *  - markers move with transform-only animated styles;
 *  - the JS thread only hands over new arrow spots (every 2.5 m) and GPS positions (~1 Hz), which
 *    are glided with timing animations so nothing jumps.
 */

/** Typical phone main camera, portrait preview filling the screen (vertical field of view). */
const VERTICAL_FOV_DEG = 63;
const ARROW_SIZE = 0.8; // metres (the unit arrow below is ~1 m long)
const MAX_ARROW_DIST = 30;

// unit arrow in the ground plane: [right, forward]
const ARROW: [number, number][] = [
  [0, 0.55],
  [0.4, 0.05],
  [0.15, 0.05],
  [0.15, -0.45],
  [-0.15, -0.45],
  [-0.15, 0.05],
  [-0.4, 0.05],
];

export interface OverlayProps {
  /** packed [x, z, dirX, dirZ, …] route-frame arrows (see arrowsAhead) */
  arrows: number[];
  /** the user's position in the route frame (GPS, snapped to the route while on it) */
  userX: number;
  userZ: number;
  /** where TRUE north lies in the sensor frame (radians): −declination + manual nudge */
  northBearing: number;
  eyeHeight: number;
  turn: NextTurn | null;
  destination: { x: number; z: number; name: string; distance: string } | null;
  /**
   * ~4×/s: camera heading in the sensor frame (radians), tilt below the horizon (radians) and which
   * sensor is used — for the compass self-calibration and the "path is to your left" hint.
   * Must be a stable function.
   */
  onOrientation: (heading: number, pitchDown: number, source: SensorSource) => void;
}

export type SensorSource = 'rotation-vector' | 'gravity+compass' | 'none';

const GLIDE = { duration: 900, easing: Easing.linear };

type View3D = {
  q: SharedValue<Orientation>;
  size: SharedValue<Screen>;
  ux: SharedValue<number>;
  uz: SharedValue<number>;
  eye: SharedValue<number>;
  north: SharedValue<number>;
};

/** Screen placement of a marker `height` m above the ground at [x, z, visible] (route frame). */
function useMarkerStyle(src: SharedValue<number[]>, height: number, v: View3D) {
  return useAnimatedStyle(() => {
    const m = src.value;
    const p =
      m[2] === 1
        ? projectPoint(
            v.q.value,
            v.size.value,
            m[0]! - v.ux.value,
            m[1]! - v.uz.value,
            height,
            v.eye.value,
            v.north.value,
          )
        : null;
    if (!p) return { opacity: 0, transform: [{ translateX: -1000 }, { translateY: -1000 }] };
    const scale = Math.max(0.55, Math.min(1.25, 14 / p[2]));
    return { opacity: 1, transform: [{ translateX: p[0] }, { translateY: p[1] }, { scale }] };
  });
}

export const ArOverlay = memo(function ArOverlay({
  arrows,
  userX,
  userZ,
  northBearing,
  eyeHeight,
  turn,
  destination,
  onOrientation,
}: OverlayProps) {
  // ---- inputs from JS → shared values (glided so GPS updates never jump) ----
  const arrowsSV = useSharedValue<number[]>(arrows);
  const ux = useSharedValue(userX);
  const uz = useSharedValue(userZ);
  const north = useSharedValue(northBearing);
  const eye = useSharedValue(eyeHeight);
  const turnSV = useSharedValue<number[]>([0, 0, 0]); // x, z, visible
  const destSV = useSharedValue<number[]>([0, 0, 0]); // x, z, visible
  const size = useSharedValue<Screen>({ width: 1, height: 1, focal: 1 });

  useEffect(() => {
    arrowsSV.value = arrows;
  }, [arrows, arrowsSV]);
  useEffect(() => {
    ux.value = withTiming(userX, GLIDE);
    uz.value = withTiming(userZ, GLIDE);
  }, [userX, userZ, ux, uz]);
  useEffect(() => {
    north.value = withTiming(northBearing, { duration: 300 });
    eye.value = eyeHeight;
  }, [northBearing, eyeHeight, north, eye]);
  useEffect(() => {
    turnSV.value = turn ? [turn.x, turn.z, 1] : [0, 0, 0];
  }, [turn, turnSV]);
  useEffect(() => {
    destSV.value = destination ? [destination.x, destination.z, 1] : [0, 0, 0];
  }, [destination, destSV]);

  // ---- orientation (UI thread) ----
  // 1) rotation vector: gyroscope-fused, smooth and responsive — lightly de-jittered;
  // 2) fallback when the phone has no such sensor (no gyroscope) or it stops updating: gravity +
  //    magnetometer, low-pass filtered (they are noisy) — slower but works on every phone.
  const q = useSharedValue<Orientation>(LEVEL);
  const quat = useSharedValue<SensorQuaternion>({ qx: 0, qy: 0, qz: 0, qw: 1 });
  const source = useSharedValue<SensorSource>('none');
  const lastRotationAt = useSharedValue(0);
  const up = useSharedValue<number[]>([0, 0, 0]);
  const mag = useSharedValue<number[]>([0, 0, 0]);

  const rotation = useAnimatedSensor(SensorType.ROTATION, {
    interval: 'auto',
    adjustToInterfaceOrientation: false,
  });
  const gravity = useAnimatedSensor(SensorType.GRAVITY, {
    interval: 'auto',
    adjustToInterfaceOrientation: false,
  });
  const magnetic = useAnimatedSensor(SensorType.MAGNETIC_FIELD, {
    interval: 'auto',
    adjustToInterfaceOrientation: false,
  });

  useAnimatedReaction(
    () => rotation.sensor.value,
    (s) => {
      if (s.qx === 0 && s.qy === 0 && s.qz === 0 && s.qw === 0) return; // no reading yet
      const p = quat.value;
      // shortest-path lerp + normalise (fine for small per-frame steps); 0.5 = gentle de-jitter
      const sign = p.qx * s.qx + p.qy * s.qy + p.qz * s.qz + p.qw * s.qw < 0 ? -1 : 1;
      const k = 0.5;
      const x = p.qx + (s.qx * sign - p.qx) * k;
      const y = p.qy + (s.qy * sign - p.qy) * k;
      const z = p.qz + (s.qz * sign - p.qz) * k;
      const w = p.qw + (s.qw * sign - p.qw) * k;
      const len = Math.sqrt(x * x + y * y + z * z + w * w) || 1;
      quat.value = { qx: x / len, qy: y / len, qz: z / len, qw: w / len };
      q.value = orientationFromQuaternion(quat.value);
      lastRotationAt.value = Date.now();
      source.value = 'rotation-vector';
    },
  );

  const fallback = () => {
    'worklet';
    if (Date.now() - lastRotationAt.value < 500) return; // the rotation vector is working
    const u = up.value;
    const m = mag.value;
    const o = orientationFromGravityMag(u[0]!, u[1]!, u[2]!, m[0]!, m[1]!, m[2]!);
    if (!o) return;
    q.set(o);
    source.set('gravity+compass');
  };
  useAnimatedReaction(
    () => gravity.sensor.value,
    (g) => {
      // Reanimated reports gravity pointing down; we want "up". Low-pass: k = 0.2
      const u = up.value;
      const first = u[0] === 0 && u[1] === 0 && u[2] === 0;
      const k = first ? 1 : 0.2;
      up.value = [
        u[0]! + (-g.x - u[0]!) * k,
        u[1]! + (-g.y - u[1]!) * k,
        u[2]! + (-g.z - u[2]!) * k,
      ];
      fallback();
    },
  );
  useAnimatedReaction(
    () => magnetic.sensor.value,
    (f) => {
      const m = mag.value;
      const first = m[0] === 0 && m[1] === 0 && m[2] === 0;
      const k = first ? 1 : 0.1; // the magnetometer is the noisiest
      mag.set([m[0]! + (f.x - m[0]!) * k, m[1]! + (f.y - m[1]!) * k, m[2]! + (f.z - m[2]!) * k]);
      fallback();
    },
  );

  // report orientation to JS ~4×/s (calibration + HUD), never per frame
  const lastReport = useSharedValue(0);
  useAnimatedReaction(
    () => q.value,
    (o) => {
      const now = Date.now();
      if (now - lastReport.value < 250 || source.value === 'none') return;
      lastReport.value = now;
      runOnJS(onOrientation)(cameraHeading(o), cameraPitchDown(o), source.value);
    },
  );

  // ---- ground arrows: projected + built into 3 Skia paths (near / mid / far) per frame ----
  const paths = useDerivedValue(() => {
    const out = [Skia.PathBuilder.Make(), Skia.PathBuilder.Make(), Skia.PathBuilder.Make()];
    const a = arrowsSV.value;
    const s = size.value;
    const rot = q.value;
    for (let i = 0; i + ARROW_STRIDE <= a.length; i += ARROW_STRIDE) {
      const rx = a[i]! - ux.value;
      const rz = a[i + 1]! - uz.value;
      const dist = Math.sqrt(rx * rx + rz * rz);
      if (dist < 0.8 || dist > MAX_ARROW_DIST) continue;
      const fx = a[i + 2]!;
      const fz = a[i + 3]!;
      // right-hand vector on the ground (route frame): forward (fx, fz) → right (−fz, fx)
      const px: number[] = [];
      const py: number[] = [];
      let ok = true;
      for (let v = 0; v < ARROW.length; v++) {
        const r = ARROW[v]![0] * ARROW_SIZE;
        const f = ARROW[v]![1] * ARROW_SIZE;
        const p = projectPoint(
          rot,
          s,
          rx - fz * r + fx * f,
          rz + fx * r + fz * f,
          0,
          eye.value,
          north.value,
        );
        if (!p) {
          ok = false;
          break;
        }
        px.push(p[0]);
        py.push(p[1]);
      }
      if (!ok) continue;
      const path = out[dist < 9 ? 0 : dist < 18 ? 1 : 2]!;
      path.moveTo(px[0]!, py[0]!);
      for (let v = 1; v < px.length; v++) path.lineTo(px[v]!, py[v]!);
      path.close();
    }
    return out.map((builder) => builder.detach());
  });
  const nearPath = useDerivedValue<SkPath>(() => paths.value[0]!);
  const midPath = useDerivedValue<SkPath>(() => paths.value[1]!);
  const farPath = useDerivedValue<SkPath>(() => paths.value[2]!);

  // ---- markers: transform-only styles (fast path) ----
  const view = { q, size, ux, uz, eye, north };
  const turnStyle = useMarkerStyle(turnSV, 2.2, view);
  const destStyle = useMarkerStyle(destSV, 2.0, view);

  // "tilt down" hint when the camera looks at or above the horizon (no ground in view)
  const tiltHint = useAnimatedStyle(() => ({ opacity: cameraPitchDown(q.value) < 0.05 ? 1 : 0 }));

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        size.set({ width, height, focal: focalFromFov(height, VERTICAL_FOV_DEG) });
      }}
    >
      <Canvas style={StyleSheet.absoluteFill}>
        <Path path={farPath} color="rgba(245, 158, 11, 0.55)" />
        <Path path={midPath} color="rgba(245, 158, 11, 0.8)" />
        <Path path={midPath} color="rgba(255, 255, 255, 0.7)" style="stroke" strokeWidth={1.5} />
        <Path path={nearPath} color="rgba(245, 158, 11, 0.95)" />
        <Path path={nearPath} color="#ffffff" style="stroke" strokeWidth={2} />
      </Canvas>

      {turn && (
        <Animated.View style={[styles.marker, turnStyle]}>
          <View style={styles.turnBadge}>
            {Math.abs(turn.angle) < 0.35 ? (
              <IconArrowUp size={30} color="#111" />
            ) : turn.angle > 0 ? (
              <IconCornerUpRight size={30} color="#111" />
            ) : (
              <IconCornerUpLeft size={30} color="#111" />
            )}
          </View>
        </Animated.View>
      )}

      {destination && (
        <Animated.View style={[styles.marker, destStyle]}>
          <View style={styles.destLabel}>
            <Text style={styles.destName} numberOfLines={1}>
              {destination.name}
            </Text>
            <Text style={styles.destDistance}>{destination.distance}</Text>
          </View>
          <IconMapPinFilled size={40} color="#ef4444" />
        </Animated.View>
      )}

      <Animated.View style={[styles.tiltHint, tiltHint]}>
        <Text style={styles.tiltText}>Tilt the phone down a little to see the arrows</Text>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  // anchored at its centre-bottom via negative margins; moved with transforms only
  marker: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 160,
    marginLeft: -80,
    marginTop: -70,
    alignItems: 'center',
  },
  turnBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#f59e0b',
    borderWidth: 3,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  destLabel: {
    maxWidth: 160,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: 'rgba(17, 17, 17, 0.8)',
    alignItems: 'center',
  },
  destName: { color: '#fff', fontSize: 13, fontWeight: '600' },
  destDistance: { color: '#fca5a5', fontSize: 12 },
  tiltHint: {
    position: 'absolute',
    alignSelf: 'center',
    bottom: '38%',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(17, 17, 17, 0.75)',
  },
  tiltText: { color: '#fff', fontSize: 13 },
});
