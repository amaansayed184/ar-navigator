import { describe, expect, it } from 'vitest';

import { streetAt, type StepAnchor } from './streetNames';

const anchors: StepAnchor[] = [
  { local: { x: 0, z: 0 }, streetName: 'Start Road', maneuver: 'depart' },
  { local: { x: 0, z: -100 }, streetName: 'MG Road', maneuver: 'left' },
  { local: { x: -80, z: -100 }, streetName: '', maneuver: 'right' },
];

describe('streetAt', () => {
  it('finds the street entered at the nearest maneuver', () => {
    expect(streetAt({ x: 3, z: -96 }, anchors)).toBe('MG Road');
  });
  it('ignores depart steps, unnamed streets and far-away maneuvers', () => {
    expect(streetAt({ x: 0, z: 0 }, anchors)).toBeNull();
    expect(streetAt({ x: -80, z: -100 }, anchors)).toBeNull();
    expect(streetAt({ x: 0, z: -200 }, anchors)).toBeNull();
  });
});
