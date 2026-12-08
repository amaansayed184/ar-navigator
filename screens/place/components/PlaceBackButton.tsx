import React from 'react';
import { TouchableOpacity } from 'react-native';
import { IconArrowLeft } from '@tabler/icons-react-native';

import { AppIcon } from '@/components/primitives/AppIcon';

interface PlaceBackButtonProps {
  topInset: number;
  onPress: () => void;
}

export function PlaceBackButton({ topInset, onPress }: PlaceBackButtonProps) {
  return (
    <TouchableOpacity
      onPress={onPress}
      className="absolute left-4 z-10 h-10 w-10 items-center justify-center rounded-full bg-surface shadow"
      style={{ top: topInset + 8 }}
    >
      <AppIcon Icon={IconArrowLeft} size="md" color="default" />
    </TouchableOpacity>
  );
}
