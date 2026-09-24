import {
  IconArrowBackUp,
  IconArrowLeft,
  IconArrowRight,
  IconArrowUp,
  IconArrowUpLeft,
  IconArrowUpRight,
  IconFlag,
  IconRotateClockwise,
  IconWalk,
} from '@tabler/icons-react-native';
import type React from 'react';

import type { TablerIconProps } from '@/components/primitives/AppIcon';
import type { ManeuverKind } from '@/types/navigation';

const ICONS: Record<ManeuverKind, React.ComponentType<TablerIconProps>> = {
  depart: IconWalk,
  arrive: IconFlag,
  straight: IconArrowUp,
  'slight-left': IconArrowUpLeft,
  left: IconArrowLeft,
  'sharp-left': IconArrowLeft,
  'slight-right': IconArrowUpRight,
  right: IconArrowRight,
  'sharp-right': IconArrowRight,
  uturn: IconArrowBackUp,
  roundabout: IconRotateClockwise,
};

export function maneuverIcon(kind: ManeuverKind): React.ComponentType<TablerIconProps> {
  return ICONS[kind];
}
