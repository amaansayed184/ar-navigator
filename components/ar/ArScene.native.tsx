import {
  ViroARScene,
  ViroBox,
  ViroMaterials,
  ViroNode,
  ViroPolygon,
  ViroSphere,
  ViroText,
  ViroTrackingStateConstants,
  type ViroCameraARHitTest,
  type ViroCameraTransform,
} from '@reactvision/react-viro';
import { memo, useEffect, useRef, useState } from 'react';

import { groundFromHits } from '@/core/geo/arCalibration';
import { RAD2DEG } from '@/core/geo/arFrame';
import type { RouteGeometry } from '@/core/route/geometry';
import { arCamera, arDiag, useArStore, type Vec3 } from '@/store/arStore';

/*
 * Performance notes (AR was laggy):
 *  - the path is a row of small, static, opaque arrows (no big translucent track, no animations,
 *    no lights: every material is unlit 'Constant', the cheapest to draw);
 *  - the camera pose is polled ~8×/s; Viro's per-frame camera / hit-test events are only switched
 *    on if polling doesn't work on the phone;
 *  - route pieces re-render only when you pass an arrow (quantised props + memo).
 */

ViroMaterials.createMaterials({
  arArrow: { diffuseColor: '#f59e0b', lightingModel: 'Constant', cullMode: 'None' },
  arTurn: { diffuseColor: '#ffffff', lightingModel: 'Constant', cullMode: 'None' },
  arDest: { diffuseColor: '#ef4444', lightingModel: 'Constant', cullMode: 'None' },
  arDestRing: {
    diffuseColor: 'rgba(239, 68, 68, 0.6)',
    lightingModel: 'Constant',
    cullMode: 'None',
    blendMode: 'Alpha',
  },
  arReticle: {
    diffuseColor: 'rgba(255, 255, 255, 0.9)',
    lightingModel: 'Constant',
    cullMode: 'None',
    blendMode: 'Alpha',
  },
});

const ARROW_SPACING = 2; // metres between ground arrows
const ARROW_COUNT = 12; // → the next ~24 m (far arrows can't sit on the ground reliably anyway)
const ARROW_SCALE: Vec3 = [0.45, 0.45, 0.45]; // ~35 cm long

// 2D shapes (polygon plane: x right, y "up" before the node rotation lays them on the ground)
const FLAT_ARROW: [number, number][] = [
  [0, 0.45],
  [0.32, 0.05],
  [0.12, 0.05],
  [0.12, -0.35],
  [-0.12, -0.35],
  [-0.12, 0.05],
  [-0.32, 0.05],
];
const SIGN_ARROW: [number, number][] = [
  [0.55, 0],
  [0.05, 0.45],
  [0.05, 0.17],
  [-0.5, 0.17],
  [-0.5, -0.17],
  [0.05, -0.17],
  [0.05, -0.45],
];
const circle = (r: number, n = 20): [number, number][] =>
  Array.from({ length: n }, (_, i) => [
    Math.cos((i / n) * Math.PI * 2) * r,
    Math.sin((i / n) * Math.PI * 2) * r,
  ]);
const RING_OUTER = circle(0.9, 24);
const RING_INNER = circle(0.65, 24);
const RETICLE = circle(0.25, 16);
const RETICLE_HOLE = circle(0.18, 16);

const yawDeg = (dx: number, dz: number) => Math.atan2(-dx, -dz) * RAD2DEG;
const FLAT: Vec3 = [-90, 0, 0];

/**
 * Small arrows on the ground at fixed spots every ARROW_SPACING m along the route, pointing the way.
 * `slot` is the last spot you passed, so arrows behind you disappear as you walk forward; this
 * re-renders once per 2 m.
 */
const PathArrows = memo(function PathArrows({ g, slot }: { g: RouteGeometry; slot: number }) {
  const items: React.ReactNode[] = [];
  for (let k = 1; k <= ARROW_COUNT; k++) {
    const d = (slot + k) * ARROW_SPACING;
    if (d > g.total - 1) break;
    const p = g.pointAt(d);
    const dir = g.segmentDirection(g.segmentAt(d));
    items.push(
      <ViroNode key={d} position={[p.x, 0.03, p.z]} rotation={[0, yawDeg(dir.x, dir.z), 0]}>
        <ViroPolygon
          vertices={FLAT_ARROW}
          holes={[]}
          rotation={FLAT}
          scale={ARROW_SCALE}
          materials={['arArrow']}
        />
      </ViroNode>,
    );
  }
  return <>{items}</>;
});

/** Sign over the next real turn (≥ 20°) within 30 m, facing the approaching user. */
const TurnSign = memo(function TurnSign({
  g,
  nextVertex,
  near,
}: {
  g: RouteGeometry;
  nextVertex: number;
  near: number;
}) {
  for (let i = Math.max(1, nextVertex); i < g.points.length - 1; i++) {
    const angle = g.turnAngleAt(i);
    if (Math.abs(angle) < (20 * Math.PI) / 180) continue;
    if (g.cumulative[i]! - near > 30) return null;
    const inc = g.segmentDirection(i - 1);
    const p = g.points[i]!;
    return (
      <ViroNode key={i} position={[p.x, 1.4, p.z]} rotation={[0, yawDeg(inc.x, inc.z), 0]}>
        <ViroPolygon
          vertices={SIGN_ARROW}
          holes={[]}
          scale={[0.7, 0.7, 0.7]}
          rotation={[0, 0, Math.atan2(Math.cos(angle), Math.sin(angle)) * RAD2DEG]}
          materials={['arTurn']}
        />
      </ViroNode>
    );
  }
  return null;
});

const Destination = memo(function Destination({
  x,
  z,
  name,
  distance,
}: {
  x: number;
  z: number;
  name: string;
  distance: string;
}) {
  return (
    <ViroNode position={[x, 0, z]}>
      <ViroPolygon
        vertices={RING_OUTER}
        holes={[RING_INNER]}
        position={[0, 0.03, 0]}
        rotation={FLAT}
        materials={['arDestRing']}
      />
      <ViroBox
        position={[0, 0.9, 0]}
        width={0.06}
        height={1.8}
        length={0.06}
        materials={['arDest']}
      />
      <ViroSphere
        position={[0, 1.95, 0]}
        radius={0.25}
        widthSegmentCount={12}
        heightSegmentCount={8}
        materials={['arDest']}
      />
      <ViroText
        text={`${name}\n${distance}`}
        position={[0, 2.6, 0]}
        width={4}
        height={1.2}
        scale={[0.6, 0.6, 0.6]}
        transformBehaviors={['billboard']}
        style={{ fontSize: 28, color: '#ffffff', textAlign: 'center', textAlignVertical: 'center' }}
        outerStroke={{ type: 'Outline', width: 2, color: '#ef4444' }}
      />
    </ViroNode>
  );
});

type SceneHandle = {
  getCameraOrientationAsync: () => Promise<{ position: number[]; forward: number[]; up: number[] }>;
  performARHitTestWithRay: (ray: number[]) => Promise<unknown>;
};

type HitResult = { type?: string; transform?: { position?: number[] } };

const setCamera = (position: number[], forward: number[], up: number[]) => {
  arCamera.position = position as Vec3;
  arCamera.forward = forward as Vec3;
  arCamera.up = up as Vec3;
  arCamera.updatedAt = Date.now();
};

/** Root AR scene (rendered by ViroARSceneNavigator). */
export function ArScene() {
  const render = useArStore((s) => s.render);
  const placement = useArStore((s) => s.placement);
  const floorY = useArStore((s) => s.floorY);
  const ground = useArStore((s) => s.ground);
  const set = useArStore((s) => s.set);
  const sceneRef = useRef<SceneHandle | null>(null);

  // ---- camera pose: poll ~8×/s; per-frame events only if polling fails on this phone ----
  const [cameraEvents, setCameraEvents] = useState(false);
  useEffect(() => {
    if (cameraEvents) return;
    let busy = false;
    let failures = 0;
    const openedAt = Date.now();
    const id = setInterval(async () => {
      if (busy) return;
      if (!sceneRef.current) {
        arDiag.camPollErr = 'no scene ref';
        if (Date.now() - openedAt > 3000) setCameraEvents(true);
        return;
      }
      busy = true;
      try {
        const o = await sceneRef.current.getCameraOrientationAsync();
        setCamera(o.position, o.forward, o.up);
        arDiag.camPollOk++;
        failures = 0;
      } catch (e) {
        arDiag.camPollErr = String((e as Error)?.message ?? e).slice(0, 60);
        if (++failures >= 5) setCameraEvents(true);
      } finally {
        busy = false;
      }
    }, 125);
    return () => clearInterval(id);
  }, [cameraEvents]);

  const onCamera = (t: ViroCameraTransform) => {
    arDiag.camEvents++;
    setCamera(t.position, t.forward, t.up);
  };

  // Tracking state from the pose itself: the tracking event stayed "unavailable" on Android while
  // tracking worked. Fresh poses that move (even a little, from hand shake) = tracking.
  const trackingEvent = useRef<'normal' | 'limited' | 'unavailable'>('normal');
  useEffect(() => {
    let last = [0, 0, 0, 0, 0];
    let lastMovedAt = 0;
    const id = setInterval(() => {
      const [px, py, pz] = arCamera.position;
      const [fx, , fz] = arCamera.forward;
      const moved =
        Math.abs(px - last[0]!) +
          Math.abs(py - last[1]!) +
          Math.abs(pz - last[2]!) +
          Math.abs(fx - last[3]!) +
          Math.abs(fz - last[4]!) >
        1e-5;
      last = [px, py, pz, fx, fz];
      const now = Date.now();
      if (moved) lastMovedAt = now;
      const alive = now - arCamera.updatedAt < 1000 && now - lastMovedAt < 2000;
      const tracking = !alive
        ? 'unavailable'
        : trackingEvent.current === 'limited'
          ? 'limited'
          : 'normal';
      if (tracking !== useArStore.getState().tracking) set({ tracking });
    }, 250);
    return () => clearInterval(id);
  }, [set]);

  // ---- ground: hit results → phone height above the ground (+ reticle before Start) ----
  const eyeRef = useRef<number | null>(null);
  const applyGround = (results: HitResult[], reticleAt: (y: number) => Vec3) => {
    const camY = arCamera.position[1];
    const y = groundFromHits(
      results
        .filter((r) => r.transform?.position)
        .map((r) => ({ y: r.transform!.position![1]!, plane: r.type !== 'FeaturePoint' })),
      camY,
    );
    const st = useArStore.getState();
    if (y == null) {
      if (!st.placement && st.ground) set({ ground: null });
      return;
    }
    // smoothed (hand bobbing / raising the phone averages out)
    const eye =
      eyeRef.current == null ? camY - y : eyeRef.current + (camY - y - eyeRef.current) * 0.3;
    eyeRef.current = eye;
    const patch: Partial<typeof st> = {};
    // Google terrain data wins once available; until then the hits estimate the eye height
    if (!st.groundTrusted && Math.abs(st.eyeHeight - eye) > 0.02) patch.eyeHeight = eye;
    if (!st.placement) patch.ground = reticleAt(y);
    if (Object.keys(patch).length) set(patch);
  };

  // Source 1 — ray probe (~3 Hz, before AND during navigation), aimed ~35° below the horizon (or
  // along the camera when it points further down) so it reaches the pavement ~2 m ahead even with
  // the phone held upright. Feature points count too: they appear long before a full plane.
  const [probeWorks, setProbeWorks] = useState(true);
  useEffect(() => {
    let busy = false;
    let failures = 0;
    const id = setInterval(async () => {
      if (busy || !sceneRef.current || !arCamera.updatedAt) return;
      busy = true;
      try {
        const [fx, fy, fz] = arCamera.forward;
        const h = Math.hypot(fx, fz) || 1;
        const ray = fy < -0.57 ? [fx, fy, fz] : [(fx / h) * 1.43, -1, (fz / h) * 1.43];
        const [cx, , cz] = arCamera.position;
        const raw = await sceneRef.current.performARHitTestWithRay(ray);
        const results = (
          Array.isArray(raw) ? raw : ((raw as { results?: unknown[] })?.results ?? [])
        ) as HitResult[];
        failures = 0;
        arDiag.probeOk++;
        applyGround(results, (y) => {
          const t = (arCamera.position[1] - y) / -ray[1]!;
          return [cx + ray[0]! * t, y, cz + ray[2]! * t];
        });
      } catch (e) {
        arDiag.probeErr = String((e as Error)?.message ?? e).slice(0, 60);
        if (++failures === 5) setProbeWorks(false);
      } finally {
        busy = false;
      }
    }, 300);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [set]);

  // Source 2 — Viro's per-frame camera-centre hit test: only if the ray probe fails on this phone.
  const lastCentreHit = useRef(0);
  const onCentreHit = (e: ViroCameraARHitTest) => {
    arDiag.hitEvents++;
    const now = Date.now();
    if (now - lastCentreHit.current < 300) return;
    lastCentreHit.current = now;
    const results = e.hitTestResults as unknown as HitResult[];
    applyGround(results, (y) => {
      const hit = results.find(
        (r) => r.transform?.position && Math.abs(r.transform.position[1]! - y) < 0.05,
      );
      return (hit?.transform?.position as Vec3) ?? [arCamera.position[0], y, arCamera.position[2]];
    });
  };

  const onTracking = (state: number) => {
    arDiag.trackEvents++;
    arDiag.lastTrackState = state;
    trackingEvent.current =
      state === ViroTrackingStateConstants.TRACKING_NORMAL
        ? 'normal'
        : state === ViroTrackingStateConstants.TRACKING_LIMITED
          ? 'limited'
          : 'unavailable';
  };

  const g = render?.geometry;
  const end = g ? g.points[g.points.length - 1]! : null;
  const progress = render?.progress ?? 0;

  return (
    <ViroARScene
      ref={sceneRef as never}
      onCameraTransformUpdate={cameraEvents ? onCamera : undefined}
      onCameraARHitTest={probeWorks ? undefined : onCentreHit}
      onTrackingUpdated={onTracking}
      anchorDetectionTypes={['PlanesHorizontal']}
    >
      {!placement && ground && (
        <ViroPolygon
          vertices={RETICLE}
          holes={[RETICLE_HOLE]}
          position={[ground[0], ground[1] + 0.01, ground[2]]}
          rotation={FLAT}
          materials={['arReticle']}
        />
      )}

      {placement && render && g && end && (
        <ViroNode
          position={[placement.x, floorY, placement.z]}
          rotation={[0, placement.yaw * RAD2DEG, 0]}
        >
          {!render.arrived && (
            <>
              <PathArrows g={g} slot={Math.floor(progress / ARROW_SPACING)} />
              <TurnSign g={g} nextVertex={render.nextVertex} near={Math.round(progress / 5) * 5} />
            </>
          )}
          <Destination x={end.x} z={end.z} name={render.destName} distance={render.destDistance} />
        </ViroNode>
      )}
    </ViroARScene>
  );
}
