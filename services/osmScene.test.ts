import { describe, expect, it } from 'vitest';

import { buildingHeight, parseOverpass, sceneBounds } from './osmScene';

const origin = { lat: 18.922, lng: 72.8347 };

describe('OSM scene parsing', () => {
  it('extrudes buildings to tagged height, levels or a default', () => {
    expect(buildingHeight({ height: '24' })).toBe(24);
    expect(buildingHeight({ 'building:levels': '4' })).toBeCloseTo(13.8);
    expect(buildingHeight({})).toBe(10);
  });

  it('converts ways to route-frame geometry and drops the repeated ring point', () => {
    const scene = parseOverpass(
      {
        elements: [
          {
            type: 'way',
            tags: { building: 'yes', 'building:levels': '3' },
            geometry: [
              { lat: 18.922, lon: 72.8347 },
              { lat: 18.9221, lon: 72.8347 },
              { lat: 18.9221, lon: 72.8348 },
              { lat: 18.922, lon: 72.8347 },
            ],
          },
          {
            type: 'way',
            tags: { highway: 'footway' },
            geometry: [
              { lat: 18.922, lon: 72.8347 },
              { lat: 18.923, lon: 72.8347 },
            ],
          },
          {
            type: 'way',
            tags: { highway: 'motorway_link' },
            geometry: [
              { lat: 1, lon: 1 },
              { lat: 2, lon: 2 },
            ],
          },
        ],
      },
      origin,
    );
    expect(scene.buildings).toHaveLength(1);
    expect(scene.buildings[0]!.footprint).toHaveLength(3);
    expect(scene.roads).toHaveLength(1);
    expect(scene.roads[0]!.kind).toBe('path');
    // 0.001° north ≈ 111 m, north = -z in the route frame
    expect(scene.roads[0]!.points[1]!.z).toBeCloseTo(-111.3, 0);
  });

  it('caps the download area for long routes around the start', () => {
    const b = sceneBounds([origin, { lat: origin.lat + 0.1, lng: origin.lng }]); // ~11 km
    expect((b.north - b.south) * 111_320).toBeLessThanOrEqual(2501);
    expect(b.south).toBeLessThan(origin.lat);
  });
});
