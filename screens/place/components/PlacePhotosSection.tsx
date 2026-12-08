import React from 'react';
import { View } from 'react-native';

import { AppSection } from '@/components/primitives/AppSection';
import { MediaStrip } from '@/components/composed/MediaStrip';
import type { PlaceMedia } from '@/types/api';

interface PlacePhotosSectionProps {
  mediaItems: PlaceMedia[];
}

export function PlacePhotosSection({ mediaItems }: PlacePhotosSectionProps) {
  if (mediaItems.length === 0) return null;
  return (
    <AppSection title="Photos">
      <View className="-mx-5">
        <MediaStrip
          media={mediaItems.map((m) => ({
            ...m,
            url: (m as any).public_url ?? m.url,
          }))}
        />
      </View>
    </AppSection>
  );
}
