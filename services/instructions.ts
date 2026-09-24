import type { ManeuverKind } from '@/types/navigation';

/** Subset of an OSRM route step (https://project-osrm.org/docs/v5.24.0/api/#stepmaneuver-object). */
export interface OsrmStep {
  name: string;
  distance: number;
  maneuver: {
    type: string;
    modifier?: string;
    bearing_after?: number;
    exit?: number;
    location: [number, number];
  };
}

const MODIFIER_KIND: Record<string, ManeuverKind> = {
  straight: 'straight',
  'slight left': 'slight-left',
  left: 'left',
  'sharp left': 'sharp-left',
  'slight right': 'slight-right',
  right: 'right',
  'sharp right': 'sharp-right',
  uturn: 'uturn',
};

const VERB: Record<ManeuverKind, string> = {
  depart: 'Head',
  arrive: 'Arrive at your destination',
  straight: 'Continue straight',
  'slight-left': 'Bear left',
  left: 'Turn left',
  'sharp-left': 'Turn sharp left',
  'slight-right': 'Bear right',
  right: 'Turn right',
  'sharp-right': 'Turn sharp right',
  uturn: 'Make a U-turn',
  roundabout: 'At the roundabout',
};

const COMPASS = [
  'north',
  'north-east',
  'east',
  'south-east',
  'south',
  'south-west',
  'west',
  'north-west',
];

export function cardinal(bearing: number): string {
  return COMPASS[Math.round((((bearing % 360) + 360) % 360) / 45) % 8]!;
}

export function maneuverKind(step: OsrmStep): ManeuverKind {
  const { type, modifier } = step.maneuver;
  if (type === 'depart') return 'depart';
  if (type === 'arrive') return 'arrive';
  if (type === 'roundabout' || type === 'rotary' || type === 'roundabout turn') return 'roundabout';
  return MODIFIER_KIND[modifier ?? 'straight'] ?? 'straight';
}

/** Turns an OSRM step into a Google-Maps-style sentence. */
export function stepInstruction(step: OsrmStep): string {
  const kind = maneuverKind(step);
  const name = step.name?.trim();
  switch (kind) {
    case 'depart':
      return `Head ${cardinal(step.maneuver.bearing_after ?? 0)}${name ? ` on ${name}` : ''}`;
    case 'arrive': {
      const side = step.maneuver.modifier;
      return side === 'left' || side === 'right'
        ? `Arrive at your destination on the ${side}`
        : VERB.arrive;
    }
    case 'roundabout':
      return step.maneuver.exit
        ? `At the roundabout, take exit ${step.maneuver.exit}${name ? ` onto ${name}` : ''}`
        : `Go around the roundabout${name ? ` onto ${name}` : ''}`;
    default:
      return `${VERB[kind]}${name ? ` onto ${name}` : ''}`;
  }
}
