import {
  ViroAmbientLight,
  ViroARScene,
  ViroBox,
  ViroMaterials,
  ViroNode,
  ViroPolygon,
  ViroQuad,
  ViroSphere,
  ViroText,
  ViroTrackingStateConstants,
  type ViroAnchor,
  type ViroCameraARHitTest,
  type ViroCameraTransform,
} from '@reactvision/react-viro';
import { memo, useEffect, useRef, useState } from 'react';

import { RAD2DEG } from '@/core/geo/arFrame';
import type { RouteGeometry } from '@/core/route/geometry';
import { floorFromPlanes } from '@/core/geo/arCalibration';
import { arCamera, arPlanes, useArStore } from '@/store/arStore';

const AMBER = 'rgba(245, 158, 11, 0.78)';
ViroMaterials.createMaterials({
  arRoute: {
    diffuseColor: AMBER,
    lightingModel: 'Constant',
    cullMode: 'None',
    blendMode: 'Alpha',
    writesToDepthBuffer: false,
  },
  arRouteDone: {
    diffuseColor: 'rgba(148, 163, 184, 0.35)',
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
    diffuseColor: 'rgba(245, 158, 11, 0.92)',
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

const RIBBON_WIDTH = 1.2; // metres — a footpath-sized track
// draw only the nearby stretch: far segments can't be grounded reliably and would float across walls
const VIEW_BEHIND = 5;
const VIEW_AHEAD = 45;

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

const yawDeg = (dx: number, dz: number) => Math.atan2(-dx, -dz) * RAD2DEG;

/** Continuous ribbon on the ground (segment quads + joint discs). Re-renders only per metre of progress. */
const Ribbon = memo(function Ribbon({ g, progress }: { g: RouteGeometry; progress: number }) {
  const from = progress - VIEW_BEHIND;
  const to = progress + VIEW_AHEAD;
  const items: React.ReactNode[] = [];
  for (let i = 0; i < g.segmentCount; i++) {
    const s0 = g.cumulative[i]!;
    const s1 = g.cumulative[i + 1]!;
    if (s1 < from || s0 > to) continue;
    const a = g.points[i]!;
    const b = g.points[i + 1]!;
    const len = g.segmentLengths[i]!;
    if (len < 0.05) continue;
    const done = s1 < progress;
    items.push(
      <ViroNode
        key={`seg-${i}`}
        position={[(a.x + b.x) / 2, 0.02, (a.z + b.z) / 2]}
        rotation={[0, yawDeg(b.x - a.x, b.z - a.z), 0]}
      >
        <ViroQuad
          width={RIBBON_WIDTH}
          height={len}
          rotation={[-90, 0, 0]}
          materials={[done ? 'arRouteDone' : 'arRoute']}
        />
      </ViroNode>,
    );
    if (i > 0) {
      items.push(
        <ViroPolygon
          key={`joint-${i}`}
          vertices={DISC}
          holes={[]}
          position={[a.x, 0.021, a.z]}
          rotation={[-90, 0, 0]}
          materials={[done ? 'arRouteDone' : 'arRoute']}
        />,
      );
    }
  }
  return <>{items}</>;
});

const FLOW_SPACING = 2.5; // metres between flowing chevrons
const FLOW_PERIOD = 1.2; // seconds for a chevron to travel one spacing

/** 0..1 looping phase, ticking at ~15 Hz — drives all AR guide animations. */
function usePhase(periodSeconds: number): number {
  const [t, setT] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const id = setInterval(() => setT((Date.now() - start) / 1000), 66);
    return () => clearInterval(id);
  }, []);
  return (t / periodSeconds) % 1;
}

/**
 * Animated guidance: chevrons flowing forward along the path, a big floating guide arrow a few metres
 * ahead pointing the way, and a pulsing sign over the next turn.
 */
function Guides({
  g,
  progress,
  nextVertex,
}: {
  g: RouteGeometry;
  progress: number;
  nextVertex: number;
}) {
  const phase = usePhase(FLOW_PERIOD);
  const wave = Math.sin(phase * Math.PI * 2);
  const items: React.ReactNode[] = [];

  // flowing chevrons: slots every FLOW_SPACING metres, all sliding forward together
  const first = Math.floor(progress / FLOW_SPACING) * FLOW_SPACING;
  for (let k = 0; k < 14; k++) {
    const d = first + (k + phase) * FLOW_SPACING;
    if (d < progress + 1 || d > g.total - 1) continue;
    const ahead = d - progress;
    // fade in near the user, fade out in the distance → reads as a stream, not static marks
    const opacity = Math.min(1, (ahead - 1) / 2) * Math.min(1, (30 - ahead) / 8);
    if (opacity <= 0.02) continue;
    const p = g.pointAt(d);
    const dir = g.directionAt(d);
    items.push(
      <ViroNode
        key={`flow-${k}`}
        position={[p.x, 0.04, p.z]}
        rotation={[0, yawDeg(dir.x, dir.z), 0]}
        opacity={opacity}
      >
        <ViroPolygon
          vertices={FLAT_ARROW}
          holes={[]}
          rotation={[-90, 0, 0]}
          materials={['arArrow']}
        />
      </ViroNode>,
    );
  }

  // big floating guide arrow ~4 m ahead at chest height, pointing along the upcoming path
  const at = Math.min(progress + 4, g.total - 0.5);
  const from = g.pointAt(at - 1.5);
  const to = g.pointAt(Math.min(at + 3, g.total));
  const gp = g.pointAt(at);
  if (Math.hypot(to.x - from.x, to.z - from.z) > 0.2) {
    items.push(
      <ViroNode
        key="guide"
        position={[gp.x, 0.95 + wave * 0.07, gp.z]}
        rotation={[0, yawDeg(to.x - from.x, to.z - from.z), 0]}
      >
        {/* tilted up towards the viewer so it reads as an arrow from eye height */}
        <ViroPolygon
          vertices={FLAT_ARROW}
          holes={[]}
          rotation={[-50, 0, 0]}
          scale={[1.7, 1.7, 1.7]}
          materials={['arGuide']}
        />
      </ViroNode>,
    );
  }

  // pulsing sign over the next real turn (≥ 20°), facing the approaching user
  for (let i = Math.max(1, nextVertex); i < g.points.length - 1; i++) {
    const angle = g.turnAngleAt(i);
    if (Math.abs(angle) < (20 * Math.PI) / 180) continue;
    if (g.cumulative[i]! - progress > 60) break;
    const inc = g.segmentDirection(i - 1);
    const p = g.points[i]!;
    const pulse = 1.4 * (1 + 0.08 * wave);
    items.push(
      <ViroNode
        key={`sign-${i}`}
        position={[p.x, 1.8 + wave * 0.1, p.z]}
        rotation={[0, yawDeg(inc.x, inc.z), 0]}
      >
        <ViroPolygon
          vertices={SIGN_ARROW}
          holes={[]}
          scale={[pulse, pulse, pulse]}
          rotation={[0, 0, Math.atan2(Math.cos(angle), Math.sin(angle)) * RAD2DEG]}
          materials={['arTurn']}
        />
      </ViroNode>,
    );
    break;
  }
  return <>{items}</>;
}

function Destination({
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
      <ViroSphere position={[0, 1.95, 0]} radius={0.3} materials={['arDest']} />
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
}

/** Root AR scene (rendered by ViroARSceneNavigator). */
export function ArScene() {
  const render = useArStore((s) => s.render);
  const placement = useArStore((s) => s.placement);
  const floorY = useArStore((s) => s.floorY);
  const ground = useArStore((s) => s.ground);
  const set = useArStore((s) => s.set);
  const lastGround = useRef(0);

  const onCamera = (t: ViroCameraTransform) => {
    arCamera.position = t.position as [number, number, number];
    arCamera.forward = t.forward as [number, number, number];
    arCamera.up = t.up as [number, number, number];
    arCamera.updatedAt = Date.now();
  };

  // continuous hit test at the screen centre → ground reticle / floor height (throttled to 5 Hz)
  const onHit = (e: ViroCameraARHitTest) => {
    const now = Date.now();
    if (now - lastGround.current < 200) return;
    lastGround.current = now;
    const hit = e.hitTestResults.find((r) => r.type !== 'FeaturePoint') ?? null;
    set({ ground: hit ? (hit.transform.position as [number, number, number]) : null });
  };

  // ARCore/ARKit horizontal planes → most plausible floor height (pavement/road below the phone)
  const onPlane = (a: ViroAnchor) => {
    if (a.type !== 'plane' || (a.alignment && !String(a.alignment).startsWith('Horizontal')))
      return;
    if (a.alignment === 'HorizontalDownward') return; // ceilings
    const y = a.position[1] + (a.center?.[1] ?? 0);
    arPlanes.set(a.anchorId, { y, area: (a.width ?? 0) * (a.height ?? 0) });
    const floor = floorFromPlanes([...arPlanes.values()], arCamera.position[1]);
    if (floor != null && floor !== useArStore.getState().planeFloorY) set({ planeFloorY: floor });
  };
  const onPlaneRemoved = (a?: ViroAnchor) => {
    if (a) arPlanes.delete(a.anchorId);
  };

  const onTracking = (state: number) => {
    set({
      tracking:
        state === ViroTrackingStateConstants.TRACKING_NORMAL
          ? 'normal'
          : state === ViroTrackingStateConstants.TRACKING_LIMITED
            ? 'limited'
            : 'unavailable',
    });
  };

  const end = render ? render.geometry.points[render.geometry.points.length - 1]! : null;

  return (
    <ViroARScene
      onCameraTransformUpdate={onCamera}
      onCameraARHitTest={placement ? undefined : onHit}
      onTrackingUpdated={onTracking}
      onAnchorFound={onPlane}
      onAnchorUpdated={onPlane}
      onAnchorRemoved={onPlaneRemoved}
      anchorDetectionTypes={['PlanesHorizontal']}
    >
      <ViroAmbientLight color="#ffffff" intensity={800} />

      {!placement && ground && (
        <ViroPolygon
          vertices={circle(0.25, 24)}
          holes={[circle(0.18, 24)]}
          position={[ground[0], ground[1] + 0.01, ground[2]]}
          rotation={[-90, 0, 0]}
          materials={['arReticle']}
        />
      )}

      {placement && render && end && (
        <ViroNode
          position={[placement.x, floorY, placement.z]}
          rotation={[0, placement.yaw * RAD2DEG, 0]}
        >
          <Ribbon g={render.geometry} progress={Math.round(render.progress)} />
          {!render.arrived && (
            <Guides g={render.geometry} progress={render.progress} nextVertex={render.nextVertex} />
          )}
          <Destination x={end.x} z={end.z} name={render.destName} distance={render.destDistance} />
        </ViroNode>
      )}
    </ViroARScene>
  );
}
