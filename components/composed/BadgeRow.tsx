import React from 'react';
import { View } from 'react-native';
import { AppIcon } from '@/components/primitives/AppIcon';
import { AppBadge } from '@/components/primitives/AppBadge';
import {
  IconDiamond,
  IconCircleCheck,
  IconMoodKid,
  IconWheelchair,
} from '@tabler/icons-react-native';

interface BadgeRowProps {
  isHiddenGem?: boolean;
  isVerified?: boolean;
  isFamilyFriendly?: boolean;
  isWheelchairAccessible?: boolean;
}

export function BadgeRow({
  isHiddenGem,
  isVerified,
  isFamilyFriendly,
  isWheelchairAccessible,
}: BadgeRowProps) {
  // If no badges are active, return nothing
  if (!isHiddenGem && !isVerified && !isFamilyFriendly && !isWheelchairAccessible) {
    return null;
  }

  return (
    <View className="flex-row flex-wrap gap-2">
      {isHiddenGem && (
        <AppBadge
          label="Hidden Gem"
          icon={<AppIcon Icon={IconDiamond} size="sm" color="inverse" />}
          variant="gem"
        />
      )}
      {isVerified && (
        <AppBadge
          label="Verified"
          icon={<AppIcon Icon={IconCircleCheck} size="sm" color="inverse" />}
          variant="verified"
        />
      )}
      {isFamilyFriendly && (
        <AppBadge
          label="Family Friendly"
          icon={<AppIcon Icon={IconMoodKid} size="sm" color="default" />}
          variant="family"
        />
      )}
      {isWheelchairAccessible && (
        <AppBadge
          label="Accessible"
          icon={<AppIcon Icon={IconWheelchair} size="sm" color="muted" />}
          variant="accessible"
        />
      )}
    </View>
  );
}
