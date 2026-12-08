import React from 'react';
import { View } from 'react-native';
import { AppCard } from '@/components/primitives/AppCard';
import { AppText } from '@/components/primitives/AppText';
import { AppBadge } from '@/components/primitives/AppBadge';
import { AppIcon } from '@/components/primitives/AppIcon';
import { IconCar, IconWalk, IconTrain, IconBus, IconStarFilled } from '@tabler/icons-react-native';
import type { TransportStrategy } from '@/types/api';
import type { TablerIconProps } from '@/components/primitives/AppIcon';

const MODE_ICON: Record<string, React.ComponentType<TablerIconProps>> = {
  walk: IconWalk,
  taxi: IconCar,
  'auto-rickshaw': IconCar,
  metro: IconTrain,
  bus: IconBus,
  'local-train': IconTrain,
  ferry: IconBus, // closest available icon
  parking: IconCar,
  airport: IconTrain,
};

const MODE_LABEL: Record<string, string> = {
  walk: 'Walk',
  taxi: 'Taxi / Ride',
  'auto-rickshaw': 'Auto-rickshaw',
  metro: 'Metro',
  bus: 'Bus',
  'local-train': 'Local Train',
  ferry: 'Ferry',
  parking: 'Parking',
  airport: 'Airport Transfer',
};

interface TransportCardProps {
  strategy: TransportStrategy;
  // Caller decides which strategy (if any) gets badged — e.g. only the first
  // of a sorted list — matching the design kit's single-badge-for-best pattern.
  label?: string;
  onPress?: () => void;
}

export function TransportCard({ strategy, label, onPress }: TransportCardProps) {
  const primaryMode = strategy.legs?.[0]?.mode ?? 'taxi';
  const ModeIcon = MODE_ICON[primaryMode] ?? IconCar;

  return (
    <AppCard variant="outlined" onPress={onPress}>
      <View className="flex-row items-center justify-between p-md">
        <View className="flex-row items-center gap-3">
          <View className="bg-primary/15 h-10 w-10 items-center justify-center rounded-full">
            <AppIcon Icon={ModeIcon} size="md" color="accent" />
          </View>

          <View className="gap-1">
            <AppText variant="title-sm">{MODE_LABEL[primaryMode] ?? 'Transport'}</AppText>
            <AppText variant="label-sm" color="muted">
              {strategy.totalDurationMinutes} min · ₹{strategy.totalCost}
            </AppText>
          </View>
        </View>

        {label && (
          <AppBadge
            label={label}
            icon={<AppIcon Icon={IconStarFilled} size="sm" color="inverse" />}
            variant="verified"
          />
        )}
      </View>
    </AppCard>
  );
}
