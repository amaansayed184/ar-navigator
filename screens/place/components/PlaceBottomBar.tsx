import React from 'react';
import { View } from 'react-native';
import { IconNavigation } from '@tabler/icons-react-native';

import { AppButton } from '@/components/primitives/AppButton';
import { AppIcon } from '@/components/primitives/AppIcon';
import { Theme } from '@/constants/theme';

interface PlaceBottomBarProps {
  bottomInset: number;
  onGetHere: () => void;
}

export function PlaceBottomBar({ bottomInset, onGetHere }: PlaceBottomBarProps) {
  return (
    <View
      className="absolute bottom-0 w-full flex-row gap-3 border-t border-surface-subtle bg-surface px-5 pt-3"
      style={{ paddingBottom: Math.max(bottomInset, 16) }}
    >
      <AppButton
        onPress={onGetHere}
        fullWidth
        leftIcon={<AppIcon Icon={IconNavigation} size="sm" color="inverse" />}
        style={{ flex: 1, borderRadius: Theme.radius.full }}
      >
        Get Here
      </AppButton>
    </View>
  );
}
