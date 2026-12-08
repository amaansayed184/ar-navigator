import React from 'react';
import { View } from 'react-native';
import { AppText } from '@/components/primitives/AppText';

interface PriceIndicatorProps {
  level: number; // 1 to 4
}

export function PriceIndicator({ level }: PriceIndicatorProps) {
  const normalizedLevel = Math.max(1, Math.min(4, Math.round(level)));

  return (
    <View className="flex-row">
      {Array.from({ length: 4 }).map((_, i) => (
        <AppText key={i} variant="label-sm" color={i < normalizedLevel ? 'accent' : 'muted'}>
          ₹
        </AppText>
      ))}
    </View>
  );
}
