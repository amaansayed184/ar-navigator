import {
  ViroAmbientLight,
  ViroAnimations,
  ViroARScene,
  ViroBox,
  ViroMaterials,
  ViroNode,
  ViroPolygon,
  ViroQuad,
  ViroSphere,
  ViroText,
  ViroTrackingStateConstants,
} from '@reactvision/react-viro';
import { memo, useEffect, useRef } from 'react';

import { groundFromHits } from '@/core/geo/arCalibration';
import { RAD2DEG } from '@/core/geo/arFrame';
import type { RouteGeometry } from '@/core/route/geometry';
import { arCamera, useArStore, type Vec3 } from '@/store/arStore';

/*
 * Performance notes (AR was laggy):
 *  - no per-frame JS events: the camera pose is polled at 10 Hz and the ground ray-tested at 4 Hz;
 *  - every animation (flowing chevrons, guide-arrow bob, turn-sign pulse) runs natively via
 *    ViroAnimations — React never re-renders to animate;
 *  - route pieces re-render only when progress moves by a whole step (quantised props + memo).
 */

const AMBER = 'rgba(245, 158, 11, 0.78)';
ViroMaterials.createMaterials({
  arRoute: {
    diffuseColor: AMBER,
    lightingModel: 'Constant',
    cullMode: 'None',
    blendMode: 'Alpha',
    writesToDepthBuffer: false,
  },
  arArrow: {
    diffuseColor: 'rgba(255, 255, 255, 0.95)',
    lightingModel: 'Constant',
    cullMode: 'None',
    blendMode: 'Alpha',
  },
  arTurn: { diffuseColor: '#f59e0b', lightingModel: 'Constant', cullMode: 'None' },
  arGuide: {
    diffuseColor: 'rgba(245, 158, 11, 0.9)',
    lightingModel: 'Constant',
    cullMode: 'None',
    blendMode: 'Alpha',
  },
  arDest: { diffuseColor: '#ef4444', lightingModel: 'Blinn', cullMode: 'None' },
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

const FLOW_SPACING = 2.5; // metres between flowing chevrons (= distance each travels per loop)

// Relative (+= / -=) chains that return to the start each loop, so looping never drifts.
ViroAnimations.registerAnimations({
  flowMove: {
    properties: { positionZ: `-=${FLOW_SPACING}`, opacity: 0.15 },
    duration: 1400,
    easing: 'Linear',
  },
  flowReset: { properties: { positionZ: `+=${FLOW_SPACING}`, opacity: 1 }, duration: 0 },
  flow: [['flowMove', 'flowReset']] as never,
  bobUp: { properties: { positionY: '+=0.06' }, duration: 800, easing: 'EaseInEaseOut' },
  bobDown: { properties: { positionY: '-=0.06' }, duration: 800, easing: 'EaseInEaseOut' },
  bob: [['bobUp', 'bobDown']] as never,
  pulseUp: {
    properties: { scaleX: '*=1.12', scaleY: '*=1.12', scaleZ: '*=1.12' },
    duration: 600,
    easing: 'EaseInEaseOut',
  },
  pulseDown: {
    properties: { scaleX: '/=1.12', scaleY: '/=1.12', scaleZ: '/=1.12' },
    duration: 600,
    easing: 'EaseInEaseOut',
  },
  pulse: [['pulseUp', 'pulseDown']] as never,
});

const RIBBON_WIDTH = 1.0; // metres — a footpath-sized track
const VIEW_AHEAD = 30; // only the nearby stretch: far parts can't sit on the ground (slopes, drift)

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
const DISC = circle(RIBBON_WIDTH / 2);
const RING_OUTER = circle(0.9, 32);
const RING_INNER = circle(0.65, 32);
const RETICLE = circle(0.25, 24);
const RETICLE_HOLE = circle(0.18, 24);

const yawDeg = (dx: number, dz: number) => Math.atan2(-dx, -dz) * RAD2DEG;
const FLOW = { name: 'flow', run: true, loop: true };
const BOB = { name: 'bob', run: true, loop: true };
const PULSE = { name: 'pulse', run: true, loop: true };

/**
 * The path from your feet onwards: the part behind you is removed, so the track shrinks from the
 * back as you walk. `from` is quantised to 0.5 m, so this re-renders ~3×/s while walking.
 */
const Ribbon = memo(function Ribbon({ g, from }: { g: RouteGeometry; from: number }) {
  const to = Math.min(g.total, from + VIEW_AHEAD);
  const items: React.ReactNode[] = [];
  for (let i = 0; i < g.segmentCount; i++) {
    const s0 = Math.max(g.cumulative[i]!, from);
    const s1 = Math.min(g.cumulative[i + 1]!, to);
    if (s1 - s0 < 0.05) continue;
    const a = g.pointAt(s0);
    const b = g.pointAt(s1);
    items.push(
      <ViroNode
        key={`seg-${i}`}
        position={[(a.x + b.x) / 2, 0.02, (a.z + b.z) / 2]}
        rotation={[0, yawDeg(b.x - a.x, b.z - a.z), 0]}
      >
        <ViroQuad
          width={RIBBON_WIDTH}
          height={s1 - s0}
          rotation={[-90, 0, 0]}
          materials={['arRoute']}
        />
      </ViroNode>,
    );
    // round joint where a new segment starts (fills the gap at turns)
    if (g.cumulative[i]! >= from) {
      items.push(
        <ViroPolygon
          key={`joint-${i}`}
          vertices={DISC}
          holes={[]}
          position={[a.x, 0.021, a.z]}
          rotation={[-90, 0, 0]}
          materials={['arRoute']}
        />,
      );
    }
  }
  return <>{items}</>;
});

/**
 * Flowing chevrons: fixed slots every FLOW_SPACING m ahead of you, each natively animated one slot
 * forward while fading, looping — reads as a stream along the path. Slots change every 2.5 m.
 */
const Chevrons = memo(function Chevrons({ g, slot }: { g: RouteGeometry; slot: number }) {
  const items: React.ReactNode[] = [];
  for (let k = 1; k <= 10; k++) {
    const d = (slot + k) * FLOW_SPACING;
    if (d + FLOW_SPACING > g.total) break;
    // keep each chevron's travel on one straight segment so it never cuts a corner
    const seg = g.segmentAt(d);
    if (d + FLOW_SPACING > g.cumulative[seg + 1]! + 0.01) continue;
    const p = g.pointAt(d);
    const dir = g.segmentDirection(seg);
    items.push(
      <ViroNode
        key={`chev-${d}`}
        position={[p.x, 0.04, p.z]}
        rotation={[0, yawDeg(dir.x, dir.z), 0]}
      >
        <ViroNode animation={FLOW}>
          <ViroPolygon
            vertices={FLAT_ARROW}
            holes={[]}
            rotation={[-90, 0, 0]}
            scale={[0.8, 0.8, 0.8]}
            materials={['arArrow']}
          />
        </ViroNode>
      </ViroNode>,
    );
  }
  return <>{items}</>;
});

/** Small floating arrow ~3.5 m ahead at knee–waist height, pointing along the upcoming path. */
const GuideArrow = memo(function GuideArrow({ g, at }: { g: RouteGeometry; at: number }) {
  const s = Math.min(at, g.total - 0.5);
  const from = g.pointAt(s - 1.5);
  const to = g.pointAt(Math.min(s + 3, g.total));
  if (Math.hypot(to.x - from.x, to.z - from.z) < 0.2) return null;
  const p = g.pointAt(s);
  return (
    <ViroNode position={[p.x, 0.7, p.z]} rotation={[0, yawDeg(to.x - from.x, to.z - from.z), 0]}>
      <ViroNode animation={BOB}>
        {/* tilted up towards the viewer so it reads as an arrow from eye height */}
        <ViroPolygon
          vertices={FLAT_ARROW}
          holes={[]}
          rotation={[-50, 0, 0]}
          scale={[0.8, 0.8, 0.8]}
          materials={['arGuide']}
        />
      </ViroNode>
    </ViroNode>
  );
});

/** Pulsing sign over the next real turn (≥ 20°), facing the approaching user. */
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
    if (g.cumulative[i]! - near > 40) return null;
    const inc = g.segmentDirection(i - 1);
    const p = g.points[i]!;
    return (
      <ViroNode
        key={`sign-${i}`}
        position={[p.x, 1.6, p.z]}
        rotation={[0, yawDeg(inc.x, inc.z), 0]}
      >
        <ViroNode animation={PULSE}>
          <ViroPolygon
            vertices={SIGN_ARROW}
            holes={[]}
            scale={[1.1, 1.1, 1.1]}
            rotation={[0, 0, Math.atan2(Math.cos(angle), Math.sin(angle)) * RAD2DEG]}
            materials={['arTurn']}
          />
        </ViroNode>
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
        rotation={[-90, 0, 0]}
        materials={['arDestRing']}
      />
      <ViroBox
        position={[0, 0.9, 0]}
        width={0.06}
        height={1.8}
        length={0.06}
        materials={['arDest']}
      />
      <ViroNode position={[0, 1.95, 0]} animation={BOB}>
        <ViroSphere radius={0.3} materials={['arDest']} />
      </ViroNode>
      <ViroText
        text={`${name}\n${distance}`}
        position={[0, 2.7, 0]}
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

/** Root AR scene (rendered by ViroARSceneNavigator). */
export function ArScene() {
  const render = useArStore((s) => s.render);
  const placement = useArStore((s) => s.placement);
  const floorY = useArStore((s) => s.floorY);
  const ground = useArStore((s) => s.ground);
  const set = useArStore((s) => s.set);
  const sceneRef = useRef<SceneHandle | null>(null);

  // camera pose at 10 Hz (instead of a native→JS event every frame)
  const trackingEvent = useRef<'normal' | 'limited' | 'unavailable'>('normal');
  useEffect(() => {
    let busy = false;
    let lastPose = [0, 0, 0, 0, 0];
    let lastMovedAt = 0;
    const id = setInterval(async () => {
      if (busy || !sceneRef.current) return;
      busy = true;
      try {
        const o = await sceneRef.current.getCameraOrientationAsync();
        arCamera.position = o.position as Vec3;
        arCamera.forward = o.forward as Vec3;
        arCamera.up = o.up as Vec3;
        arCamera.updatedAt = Date.now();
        // Tracking state from the pose itself: the tracking event isn't reliable on every Android
        // build (it stayed "unavailable" while tracking worked). A pose that moves = tracking.
        const moved =
          Math.abs(o.position[0]! - lastPose[0]) +
            Math.abs(o.position[1]! - lastPose[1]) +
            Math.abs(o.position[2]! - lastPose[2]) +
            Math.abs(o.forward[0]! - lastPose[3]) +
            Math.abs(o.forward[2]! - lastPose[4]) >
          1e-5;
        lastPose = [o.position[0]!, o.position[1]!, o.position[2]!, o.forward[0]!, o.forward[2]!];
        if (moved) lastMovedAt = Date.now();
        const alive = Date.now() - lastMovedAt < 1500;
        const tracking = !alive
          ? 'unavailable'
          : trackingEvent.current === 'limited'
            ? 'limited'
            : 'normal';
        if (tracking !== useArStore.getState().tracking) set({ tracking });
      } catch {
        // scene not ready yet
      } finally {
        busy = false;
      }
    }, 100);
    return () => clearInterval(id);
  }, [set]);

  // Ground probe (~3 Hz, before AND during navigation). The ray is aimed ~35° below the horizon
  // (or along the camera when it already points further down), so it reaches the pavement ~2 m
  // ahead even while the phone is held upright to walk. Feature points count too — they appear
  // within a second on most surfaces, long before ARCore reports a full plane.
  useEffect(() => {
    let busy = false;
    let eye: number | null = null;
    const id = setInterval(async () => {
      if (busy || !sceneRef.current || !arCamera.updatedAt) return;
      busy = true;
      try {
        const [fx, fy, fz] = arCamera.forward;
        const h = Math.hypot(fx, fz) || 1;
        const ray = fy < -0.57 ? [fx, fy, fz] : [(fx / h) * 1.43, -1, (fz / h) * 1.43];
        const raw = await sceneRef.current.performARHitTestWithRay(ray);
        const results = (
          Array.isArray(raw) ? raw : ((raw as { results?: unknown[] })?.results ?? [])
        ) as HitResult[];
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
        // phone height above the ground, smoothed (hand bobbing / raising the phone averages out)
        eye = eye == null ? camY - y : eye + (camY - y - eye) * 0.3;
        const patch: Partial<typeof st> = {};
        // Google terrain data wins once available; until then the probe estimates the eye height
        if (!st.groundTrusted && Math.abs(st.eyeHeight - eye) > 0.02) patch.eyeHeight = eye;
        if (!st.placement) {
          // reticle where the ray meets the ground
          const t = (camY - y) / -ray[1]!;
          const [cx, , cz] = arCamera.position;
          patch.ground = [cx + ray[0]! * t, y, cz + ray[2]! * t];
        }
        if (Object.keys(patch).length) set(patch);
      } catch {
        // ignore
      } finally {
        busy = false;
      }
    }, 300);
    return () => clearInterval(id);
  }, [set]);

  const onTracking = (state: number) => {
    const tracking =
      state === ViroTrackingStateConstants.TRACKING_NORMAL
        ? 'normal'
        : state === ViroTrackingStateConstants.TRACKING_LIMITED
          ? 'limited'
          : 'unavailable';
    trackingEvent.current = tracking; // only used to show "limited"; see the camera poll
  };

  const g = render?.geometry;
  const end = g ? g.points[g.points.length - 1]! : null;
  const progress = render?.progress ?? 0;

  return (
    <ViroARScene
      ref={sceneRef as never}
      onTrackingUpdated={onTracking}
      anchorDetectionTypes={['PlanesHorizontal']}
    >
      <ViroAmbientLight color="#ffffff" intensity={800} />

      {!placement && ground && (
        <ViroPolygon
          vertices={RETICLE}
          holes={[RETICLE_HOLE]}
          position={[ground[0], ground[1] + 0.01, ground[2]]}
          rotation={[-90, 0, 0]}
          materials={['arReticle']}
        />
      )}

      {placement && render && g && end && (
        <ViroNode
          position={[placement.x, floorY, placement.z]}
          rotation={[0, placement.yaw * RAD2DEG, 0]}
        >
          {/* floor height: Google terrain data when available, else the ground probe */}
          <Ribbon g={g} from={Math.floor(progress * 2) / 2} />
          {!render.arrived && (
            <>
              <Chevrons g={g} slot={Math.floor(progress / FLOW_SPACING)} />
              <GuideArrow g={g} at={Math.round((progress + 3.5) * 2) / 2} />
              <TurnSign g={g} nextVertex={render.nextVertex} near={Math.round(progress)} />
            </>
          )}
          <Destination x={end.x} z={end.z} name={render.destName} distance={render.destDistance} />
        </ViroNode>
      )}
    </ViroARScene>
  );
}
