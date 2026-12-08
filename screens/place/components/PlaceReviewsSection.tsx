import React from 'react';
import { View } from 'react-native';

import { AppButton } from '@/components/primitives/AppButton';
import { AppSection } from '@/components/primitives/AppSection';
import { AppText } from '@/components/primitives/AppText';
import { ReviewCard } from '@/components/composed/ReviewCard';

interface PlaceReviewsSectionProps {
  reviews: any[];
  placeId: string;
  currentUserId?: string;
  onWriteReview: () => void;
}

export function PlaceReviewsSection({
  reviews,
  placeId,
  currentUserId,
  onWriteReview,
}: PlaceReviewsSectionProps) {
  return (
    <AppSection title="Reviews">
      <View className="gap-3">
        {reviews.length > 0 ? (
          reviews.map((review: any, i: number) => (
            <ReviewCard
              key={review.id ?? i}
              review={review}
              placeId={placeId}
              isOwnReview={!!currentUserId && review.user_id === currentUserId}
              onEditPress={onWriteReview}
            />
          ))
        ) : (
          <View className="mb-md items-center justify-center rounded-xl border border-surface-raised bg-surface-subtle py-xl">
            <AppText variant="body-md" color="muted">
              No reviews yet. Be the first!
            </AppText>
          </View>
        )}

        <AppButton variant="secondary" onPress={onWriteReview}>
          Write a Review
        </AppButton>
      </View>
    </AppSection>
  );
}
