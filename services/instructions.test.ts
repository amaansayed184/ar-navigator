import { describe, expect, it } from 'vitest';

import {
  cardinal,
  maneuverKind,
  stepInstruction,
  valhallaManeuverKind,
  type OsrmStep,
} from './instructions';

const step = (
  type: string,
  modifier?: string,
  name = '',
  extra: Partial<OsrmStep['maneuver']> = {},
): OsrmStep => ({
  name,
  distance: 10,
  maneuver: { type, modifier, location: [72.83, 18.92], ...extra },
});

describe('OSRM step → instruction', () => {
  it('describes departure with a compass direction', () => {
    expect(
      stepInstruction(step('depart', undefined, 'Apollo Bandar', { bearing_after: 310 })),
    ).toBe('Head north-west on Apollo Bandar');
  });

  it('describes turns with street names', () => {
    expect(stepInstruction(step('turn', 'left', 'Prem J. Ramchandani Road'))).toBe(
      'Turn left onto Prem J. Ramchandani Road',
    );
    expect(stepInstruction(step('turn', 'slight right'))).toBe('Bear right');
    expect(maneuverKind(step('end of road', 'sharp left'))).toBe('sharp-left');
  });

  it('describes roundabouts and arrival', () => {
    expect(stepInstruction(step('roundabout', 'right', 'MG Road', { exit: 2 }))).toBe(
      'At the roundabout, take exit 2 onto MG Road',
    );
    expect(stepInstruction(step('arrive', 'left'))).toBe('Arrive at your destination on the left');
  });

  it('maps bearings to compass words', () => {
    expect(cardinal(0)).toBe('north');
    expect(cardinal(95)).toBe('east');
    expect(cardinal(-45)).toBe('north-west');
  });
});

describe('valhallaManeuverKind', () => {
  it('maps Valhalla maneuver types', () => {
    expect(valhallaManeuverKind(1)).toBe('depart');
    expect(valhallaManeuverKind(4)).toBe('arrive');
    expect(valhallaManeuverKind(8)).toBe('straight');
    expect(valhallaManeuverKind(10)).toBe('right');
    expect(valhallaManeuverKind(15)).toBe('left');
    expect(valhallaManeuverKind(16)).toBe('slight-left');
    expect(valhallaManeuverKind(26)).toBe('roundabout');
  });
});
