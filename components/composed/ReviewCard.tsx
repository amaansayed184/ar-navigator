import { useState } from 'react';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { TouchableOpacity, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { IconThumbUp, IconThumbUpFilled, IconPencil } from '@tabler/icons-react-native';

import { AppCard } from '@/components/primitives/AppCard';
import { AppText } from '@/components/primitives/AppText';
import { AppIcon } from '@/components/primitives/AppIcon';
import { useIncrementHelpful, useDecrementHelpful } from '@/hooks/useCommunity';
import type { Review } from '@/types/api';

import { RatingRow } from './RatingRow';

dayjs.extend(relativeTime);

interface ReviewCardProps {
  review: Review;
  placeId: string;
  // Whether this review belongs to the currently logged-in user — shows an
  // Edit affordance that opens ReviewSheet in its pre-filled edit mode.
  isOwnReview?: boolean;
  onEditPress?: () => void;
}

function helpfulLabel(count: number): string {
  if (count === 0) return 'Was this helpful?';
  if (count === 1) return '1 person found this helpful';
  return `${count} people found this helpful`;
}

export function ReviewCard({ review, placeId, isOwnReview, onEditPress }: ReviewCardProps) {
  const comment = review.review ?? null;
  const createdAt = review.created_at ?? null;
  const helpfulCount = review.helpful_count ?? 0;

  // The backend doesn't track *who* marked a review helpful (a plain
  // counter, no per-user join table) — this local flag is what makes the
  // button feel like a toggle client-side (undo = decrement), it isn't a
  // real per-user vote record.
  const [markedHelpful, setMarkedHelpful] = useState(false);
  const { mutate: markHelpful, isPending: isMarking } = useIncrementHelpful();
  const { mutate: unmarkHelpful, isPending: isUnmarking } = useDecrementHelpful();
  const isTogglingHelpful = isMarking || isUnmarking;

  const handleToggleHelpful = () => {
    if (isTogglingHelpful) return;
    Haptics.selectionAsync();

    if (markedHelpful) {
      setMarkedHelpful(false);
      unmarkHelpful({ id: review.id, placeId }, { onError: () => setMarkedHelpful(true) });
    } else {
      setMarkedHelpful(true);
      markHelpful({ id: review.id, placeId }, { onError: () => setMarkedHelpful(false) });
    }
  };

  return (
    <AppCard>
      <View className="gap-2 p-5">
        <View className="mb-xs flex-row items-center justify-between">
          <View className="flex-row items-center">
            <View className="mr-sm h-8 w-8 items-center justify-center rounded-full bg-surface-raised">
              <AppText variant="label-sm" color="default">
                {review.user_profile?.display_name?.[0]?.toUpperCase() || 'U'}
              </AppText>
            </View>
            <View>
              <AppText variant="label-md">
                {review.user_profile?.display_name || 'Anonymous User'}
              </AppText>
              {createdAt && (
                <AppText variant="label-sm" color="muted">
                  {dayjs(createdAt).fromNow()}
                </AppText>
              )}
            </View>
          </View>
          <View className="flex-row items-center gap-sm">
            <RatingRow rating={Number(review.rating)} />
            {isOwnReview && (
              <TouchableOpacity
                onPress={onEditPress}
                className="p-1"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <AppIcon Icon={IconPencil} size="sm" color="muted" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {comment && (
          <AppText variant="body-sm" color="muted" numberOfLines={4}>
            {comment}
          </AppText>
        )}

        <View className="mt-xs flex-row items-center justify-between border-t border-surface-subtle pt-sm">
          <AppText variant="label-sm" color={helpfulCount > 0 ? 'default' : 'muted'}>
            {helpfulLabel(helpfulCount)}
          </AppText>
          <TouchableOpacity
            onPress={handleToggleHelpful}
            disabled={isTogglingHelpful}
            className="flex-row items-center gap-1 px-xs py-1"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <AppIcon
              Icon={markedHelpful ? IconThumbUpFilled : IconThumbUp}
              size="sm"
              color={markedHelpful ? 'accent' : 'muted'}
            />
            <AppText variant="label-sm" color={markedHelpful ? 'accent' : 'muted'}>
              Helpful
            </AppText>
          </TouchableOpacity>
        </View>
      </View>
    </AppCard>
  );
}
