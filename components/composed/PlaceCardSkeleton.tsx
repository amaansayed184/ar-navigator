import React from 'react';
import { View } from 'react-native';

import { SkeletonBox } from '@/components/primitives/SkeletonBox';
import { Colors } from '@/constants/colors';
import { useAppTheme } from '@/context/ThemeContext';

interface PlaceCardSkeletonProps {
  variant?: 'grid' | 'featured' | 'list';
}

export function PlaceCardSkeleton({ variant = 'grid' }: PlaceCardSkeletonProps) {
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];

  const shape = palette.outline;

  if (variant === 'featured') {
    return (
      <View style={{ backgroundColor: palette.surfaceRaised, borderRadius: 24, marginBottom: 16 }}>
        <SkeletonBox>
          <View style={{ flexDirection: 'column' }}>
            <View style={{ width: '100%', height: 224, backgroundColor: shape }} />
            <View style={{ padding: 16, gap: 12 }}>
              <View style={{ height: 22, borderRadius: 6, width: '70%', backgroundColor: shape }} />
              <View style={{ height: 14, borderRadius: 4, width: '40%', backgroundColor: shape }} />
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                <View style={{ height: 28, width: 80, borderRadius: 14, backgroundColor: shape }} />
                <View style={{ height: 28, width: 70, borderRadius: 14, backgroundColor: shape }} />
              </View>
            </View>
          </View>
        </SkeletonBox>
      </View>
    );
  }

  if (variant === 'list') {
    return (
      <View style={{ marginBottom: 12 }}>
        <SkeletonBox>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ width: 110, height: 110, borderRadius: 16, backgroundColor: shape }} />
            <View style={{ flex: 1, gap: 8, justifyContent: 'center' }}>
              <View style={{ height: 16, borderRadius: 4, width: '80%', backgroundColor: shape }} />
              <View style={{ height: 12, borderRadius: 4, width: '50%', backgroundColor: shape }} />
              <View style={{ height: 12, borderRadius: 4, width: '40%', backgroundColor: shape }} />
            </View>
          </View>
        </SkeletonBox>
      </View>
    );
  }

  // Grid variant
  return (
    <View style={{ marginBottom: 16 }}>
      <SkeletonBox>
        <View style={{ gap: 8 }}>
          {/* Image Box */}
          <View
            style={{
              width: '100%',
              aspectRatio: 4 / 5,
              borderRadius: 16,
              backgroundColor: shape,
            }}
          />
          {/* Info */}
          <View style={{ paddingHorizontal: 4, gap: 6 }}>
            <View style={{ height: 16, borderRadius: 4, width: '85%', backgroundColor: shape }} />
            <View style={{ height: 12, borderRadius: 4, width: '60%', backgroundColor: shape }} />
          </View>
        </View>
      </SkeletonBox>
    </View>
  );
}
