/**
 * Off-screen destination indicator math (pure). Input is the destination in camera terms;
 * output says whether the 3D tag is in view or which side of the screen to show a "turn" arrow.
 * Only horizontal direction matters for walking guidance — a destination above/below the view
 * just needs a tilt, so it still counts as in view.
 */

export interface CameraSpaceTarget {
  /** true when the target is behind the camera plane */
  behind: boolean;
  /** NDC (-1..1) when in front of the camera; ignored when behind */
  ndcX: number;
  ndcY: number;
  /** view-space x (right positive) — used to pick a side when the target is behind */
  viewX: number;
}

export interface EdgeIndicator {
  onScreen: boolean;
  /** position as a fraction of the viewport (0..1, y down) */
  x: number;
  y: number;
  /** arrow rotation in radians for CSS (0 = pointing right, positive = clockwise) */
  angle: number;
  side: 'left' | 'right';
}

const SAFE_X = 0.85; // horizontal NDC extent treated as "in view"
const EDGE_X = 0.05; // arrow inset from the screen edge (fraction of width)
const BAND = [0.35, 0.65] as const; // keep the arrow in the middle band, clear of the HUD cards

export function computeEdgeIndicator(t: CameraSpaceTarget): EdgeIndicator {
  const clampY = (y: number) => Math.min(BAND[1], Math.max(BAND[0], y));
  if (!t.behind && Math.abs(t.ndcX) <= SAFE_X) {
    return {
      onScreen: true,
      x: (t.ndcX + 1) / 2,
      y: clampY((1 - t.ndcY) / 2),
      angle: 0,
      side: t.ndcX >= 0 ? 'right' : 'left',
    };
  }
  const side = (t.behind ? t.viewX : t.ndcX) >= 0 ? 'right' : 'left';
  return {
    onScreen: false,
    x: side === 'right' ? 1 - EDGE_X : EDGE_X,
    y: t.behind ? 0.5 : clampY((1 - t.ndcY) / 2),
    angle: side === 'right' ? 0 : Math.PI,
    side,
  };
}
