import React from 'react';
import { View } from 'react-native';
import { AppText } from '@/components/primitives/AppText';
import { AppIcon } from '@/components/primitives/AppIcon';
import { IconStarFilled } from '@tabler/icons-react-native';

interface RatingRowProps {
  rating: number;
  count?: number;
}

export function RatingRow({ rating, count }: RatingRowProps) {
  const hasRating = rating > 0;

  return (
    <View className="flex-row items-center gap-1">
      <AppIcon Icon={IconStarFilled} size="sm" color={hasRating ? 'accent' : 'muted'} />
      <AppText variant="label-sm" color={hasRating ? 'default' : 'muted'}>
        {hasRating ? rating.toFixed(1) : 'No reviews'}
        {hasRating && count != null && count > 0 ? ` (${count})` : ''}
      </AppText>
    </View>
  );
}
