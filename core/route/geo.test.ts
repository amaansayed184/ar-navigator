import { describe, expect, it } from 'vitest';
import { NavigationEngine } from '../nav/navigationEngine';
import { computeEdgeIndicator } from '../ui/edgeIndicator';
import { decodePolyline, routeFromLatLngs, toLocal } from './geo';

describe('geo adapter', () => {
  it('decodes the reference Google polyline', () => {
    const pts = decodePolyline('_p~iF~ps|U_ulLnnqC_mqNvxq`@');
    expect(pts).toHaveLength(3);
    expect(pts[0]).toEqual({ lat: 38.5, lng: -120.2 });
    expect(pts[1]).toEqual({ lat: 40.7, lng: -120.95 });
    expect(pts[2]).toEqual({ lat: 43.252, lng: -126.453 });
  });

  it('decodes precision-6 polylines (Valhalla)', () => {
    const pts = decodePolyline('_p~iF~ps|U', 6);
    expect(pts[0]!.lat).toBeCloseTo(3.85, 6);
    expect(pts[0]!.lng).toBeCloseTo(-12.02, 6);
  });

  it('projects lat/lng to local metres (x = east, z = -north)', () => {
    const origin = { lat: 19.076, lng: 72.8777 };
    const north = toLocal({ lat: origin.lat + 0.0001, lng: origin.lng }, origin);
    expect(north.x).toBeCloseTo(0, 5);
    expect(north.z).toBeCloseTo(-11.13, 1);
    const east = toLocal({ lat: origin.lat, lng: origin.lng + 0.0001 }, origin);
    expect(east.x).toBeCloseTo(11.13 * Math.cos((origin.lat * Math.PI) / 180), 1);
  });

  it('builds a navigable route from coordinates', () => {
    const o = { lat: 19.076, lng: 72.8777 };
    const route = routeFromLatLngs({ id: 'p1', name: 'Gateway' }, [
      o,
      { lat: o.lat + 0.0002, lng: o.lng },
      { lat: o.lat + 0.0002, lng: o.lng + 0.00005 }, // dropped? no: ~5 m east
      { lat: o.lat + 0.0002, lng: o.lng + 0.0002 },
    ]);
    expect(route.points[0]!.id).toBe('start');
    expect(route.points[route.points.length - 1]!.id).toBe('destination');
    const engine = new NavigationEngine(route);
    const s = engine.update({ position: { x: 0, z: 0 }, heading: 0 }); // heading 0 = north here
    expect(s.totalMeters).toBeGreaterThan(40);
    expect(s.instruction.then).toBe('Then turn right');
  });
});

describe('edge indicator', () => {
  it('is on-screen for a target near the centre', () => {
    expect(computeEdgeIndicator({ behind: false, ndcX: 0.1, ndcY: 0, viewX: 0 }).onScreen).toBe(
      true,
    );
  });
  it('clamps to the right edge for a target off to the right', () => {
    const e = computeEdgeIndicator({ behind: false, ndcX: 3, ndcY: 0.2, viewX: 1 });
    expect(e.onScreen).toBe(false);
    expect(e.side).toBe('right');
    expect(e.x).toBeGreaterThan(0.9);
  });
  it('treats a target above the view (but horizontally in view) as on-screen', () => {
    expect(computeEdgeIndicator({ behind: false, ndcX: 0.3, ndcY: 1.6, viewX: 1 }).onScreen).toBe(
      true,
    );
  });
  it('points sideways (never up) when the target is behind', () => {
    const e = computeEdgeIndicator({ behind: true, ndcX: 0, ndcY: 0, viewX: -2 });
    expect(e.side).toBe('left');
    expect(e.y).toBeCloseTo(0.5);
  });
});
