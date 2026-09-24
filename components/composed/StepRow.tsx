import { View } from 'react-native';

import { AppIcon } from '@/components/primitives/AppIcon';
import { AppText } from '@/components/primitives/AppText';
import { Colors } from '@/constants/colors';
import { useAppTheme } from '@/context/ThemeContext';
import type { RouteStep } from '@/types/navigation';
import { formatDistance } from '@/utils/format';

import { maneuverIcon } from './ManeuverIcon';

export function StepRow({ step, last }: { step: RouteStep; last?: boolean }) {
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];
  return (
    <View className="flex-row gap-md">
      <View className="items-center">
        <View
          className="h-9 w-9 items-center justify-center rounded-full"
          style={{
            backgroundColor: step.maneuver === 'arrive' ? palette.error : palette.surfaceSubtle,
          }}
        >
          <AppIcon
            Icon={maneuverIcon(step.maneuver)}
            size="sm"
            color={step.maneuver === 'arrive' ? 'inverse' : 'accent'}
          />
        </View>
        {!last && <View className="w-0.5 flex-1" style={{ backgroundColor: palette.outline }} />}
      </View>
      <View className="flex-1 gap-xs pb-lg">
        <AppText variant="body-md">{step.instruction}</AppText>
        {step.distanceMeters > 0 && step.maneuver !== 'arrive' && (
          <AppText variant="label-md" color="muted">
            {formatDistance(step.distanceMeters)}
          </AppText>
        )}
      </View>
    </View>
  );
}
