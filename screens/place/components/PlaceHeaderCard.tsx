import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import {
  IconBookmark,
  IconBookmarkFilled,
  IconMapPin,
  IconSparkles,
} from '@tabler/icons-react-native';

import { AppCard } from '@/components/primitives/AppCard';
import { AppIcon } from '@/components/primitives/AppIcon';
import { AppText } from '@/components/primitives/AppText';
import { RatingRow } from '@/components/composed/RatingRow';
import { PriceIndicator } from '@/components/composed/PriceIndicator';
import { BadgeRow } from '@/components/composed/BadgeRow';

interface PlaceHeaderCardProps {
  place: any;
  rating: number;
  reviewCount: number;
  areaLabel: string;
  visitDuration: string | null;
  isSaved: boolean;
  onToggleSave: () => void;
}

export function PlaceHeaderCard({
  place,
  rating,
  reviewCount,
  areaLabel,
  visitDuration,
  isSaved,
  onToggleSave,
}: PlaceHeaderCardProps) {
  return (
    <AppCard variant="default">
      <View className="gap-lg p-lg">
        <View className="flex-row items-start justify-between gap-md">
          <View className="flex-1 gap-sm">
            <View className="flex-row flex-wrap items-center gap-sm">
              <View className="flex-row items-center gap-xs rounded-full bg-surface-subtle px-md py-sm">
                <AppIcon Icon={IconSparkles} size="sm" color="accent" />
                <AppText variant="label-sm" color="accent">
                  Curated place
                </AppText>
              </View>
              {place.metadata?.hidden_gem && (
                <View className="rounded-full bg-secondary px-md py-sm">
                  <AppText variant="label-sm" color="inverse">
                    Hidden Gem
                  </AppText>
                </View>
              )}
            </View>

            <AppText variant="title-lg">{place.name}</AppText>

            <View className="flex-row flex-wrap items-center gap-sm">
              {rating > 0 && <RatingRow rating={rating} count={reviewCount} />}
              <View className="flex-row items-center gap-xs">
                <AppIcon Icon={IconMapPin} size="sm" color="muted" />
                <AppText variant="label-sm" color="muted">
                  {areaLabel}
                </AppText>
              </View>
              {place.price_level != null && <PriceIndicator level={place.price_level} />}
            </View>
          </View>

          <TouchableOpacity
            onPress={onToggleSave}
            className="h-11 w-11 items-center justify-center rounded-full bg-surface-subtle"
          >
            <AppIcon
              Icon={isSaved ? IconBookmarkFilled : IconBookmark}
              size="md"
              color={isSaved ? 'accent' : 'default'}
            />
          </TouchableOpacity>
        </View>

        <View className="flex-row gap-sm">
          <View className="flex-1 gap-xs rounded-lg bg-surface-subtle p-md">
            <AppText variant="label-sm" color="muted">
              Visit Time
            </AppText>
            <AppText variant="label-md">
              {visitDuration ?? place.metadata?.best_visit_time ?? 'Flexible'}
            </AppText>
          </View>
          <View className="flex-1 gap-xs rounded-lg bg-surface-subtle p-md">
            <AppText variant="label-sm" color="muted">
              Crowd Feel
            </AppText>
            <AppText variant="label-md">
              {place.metadata?.noise_level ?? place.metadata?.difficulty ?? 'Easy'}
            </AppText>
          </View>
          <View className="flex-1 gap-xs rounded-lg bg-surface-subtle p-md">
            <AppText variant="label-sm" color="muted">
              Cost
            </AppText>
            <AppText variant="label-md">
              {place.metadata?.average_cost ? `₹${place.metadata.average_cost}` : 'Varies'}
            </AppText>
          </View>
        </View>

        <BadgeRow
          isHiddenGem={place.metadata?.hidden_gem}
          isVerified={place.metadata?.verified}
          isFamilyFriendly={place.metadata?.family_friendly}
          isWheelchairAccessible={place.metadata?.wheelchair_accessible}
        />
      </View>
    </AppCard>
  );
}
