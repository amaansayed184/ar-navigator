import React from 'react';
import { View, Dimensions } from 'react-native';
import { Image } from 'expo-image';
import Carousel from 'react-native-reanimated-carousel';
import { IconMapPin } from '@tabler/icons-react-native';

import { AppIcon } from '@/components/primitives/AppIcon';
import { Theme } from '@/constants/theme';
import { DEFAULT_BLURHASH } from '@/constants/blurhash';
import type { AppColors } from '@/constants/colors';
import type { PlaceMedia } from '@/types/api';
import { HERO_HEIGHT } from '../utils';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface PlaceHeroProps {
  heroImages: PlaceMedia[];
  carouselIndex: number;
  onSnapToItem: (index: number) => void;
  palette: AppColors;
}

export function PlaceHero({ heroImages, carouselIndex, onSnapToItem, palette }: PlaceHeroProps) {
  return (
    <View style={{ height: HERO_HEIGHT, backgroundColor: palette.surfaceSubtle }}>
      {heroImages.length > 0 ? (
        <Carousel
          width={SCREEN_WIDTH}
          height={HERO_HEIGHT}
          data={heroImages}
          onSnapToItem={onSnapToItem}
          renderItem={({ item }) => (
            <Image
              source={{ uri: (item as any).public_url ?? (item as any).url }}
              style={{ width: '100%', height: '100%' }}
              contentFit="cover"
              placeholder={{ blurhash: DEFAULT_BLURHASH }}
              transition={200}
            />
          )}
        />
      ) : (
        <View className="flex-1 items-center justify-center">
          <AppIcon Icon={IconMapPin} size="lg" color="muted" />
        </View>
      )}

      {heroImages.length > 1 && (
        <View className="absolute bottom-3 w-full flex-row items-center justify-center gap-1.5">
          {heroImages.map((_, i) => (
            <View
              key={i}
              style={{
                width: i === carouselIndex ? 20 : 6,
                height: 6,
                borderRadius: Theme.radius.xs,
                backgroundColor:
                  i === carouselIndex ? palette.onBackground : palette.onSurfaceMuted,
                opacity: i === carouselIndex ? 1 : 0.6,
              }}
            />
          ))}
        </View>
      )}
    </View>
  );
}
