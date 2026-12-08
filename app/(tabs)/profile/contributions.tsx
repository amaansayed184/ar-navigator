import React, { useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { IconArrowLeft } from '@tabler/icons-react-native';

import { AppScreen } from '@/components/primitives/AppScreen';
import { AppText } from '@/components/primitives/AppText';
import { AppIcon } from '@/components/primitives/AppIcon';
import { AppCard } from '@/components/primitives/AppCard';
import { AppChip } from '@/components/primitives/AppChip';
import { LoadingState } from '@/components/primitives/LoadingState';
import { EmptyState } from '@/components/primitives/EmptyState';
import { RatingRow } from '@/components/composed/RatingRow';
import { Colors } from '@/constants/colors';
import { useAppTheme } from '@/context/ThemeContext';
import { useUserReviews, useUserThemeVotes } from '@/hooks/useCommunity';
import { useUserSuggestions } from '@/hooks/useSuggestions';
import type { ReviewWithPlace, ThemeVoteWithPlace, SuggestionWithPlace } from '@/types/api';
import dayjs from 'dayjs';

type Tab = 'reviews' | 'votes' | 'edits';

const TABS: { id: Tab; label: string }[] = [
  { id: 'reviews', label: 'Reviews' },
  { id: 'votes', label: 'Theme votes' },
  { id: 'edits', label: 'Suggested edits' },
];

function SuggestionStatusChip({ status }: { status: SuggestionWithPlace['status'] }) {
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];
  const config = {
    pending: { bg: palette.warning, label: 'Pending' },
    approved: { bg: palette.success, label: 'Approved' },
    rejected: { bg: palette.error, label: 'Rejected' },
  }[status];

  return (
    <View
      className="self-start rounded-full px-sm py-0.5"
      style={{ backgroundColor: `${config.bg}22` }}
    >
      <AppText variant="label-sm" color="default">
        {config.label}
      </AppText>
    </View>
  );
}

function ReviewRow({ review }: { review: ReviewWithPlace }) {
  return (
    <AppCard variant="default" className="mb-md p-md">
      <View className="mb-xs flex-row items-center justify-between">
        <AppText variant="title-sm">{review.place_name}</AppText>
        <AppText variant="label-sm" color="muted">
          {dayjs(review.created_at).format('MMM D')}
        </AppText>
      </View>
      <RatingRow rating={review.rating} />
      {review.review && (
        <View className="mt-xs">
          <AppText variant="body-sm" color="muted">
            {review.review}
          </AppText>
        </View>
      )}
    </AppCard>
  );
}

function VoteRow({ vote }: { vote: ThemeVoteWithPlace }) {
  return (
    <AppCard variant="default" className="mb-md flex-row items-center justify-between p-md">
      <AppText variant="body-md">{vote.place_name}</AppText>
      <AppChip label={vote.theme_name} variant="tag" />
    </AppCard>
  );
}

function EditRow({ suggestion }: { suggestion: SuggestionWithPlace }) {
  return (
    <AppCard variant="default" className="mb-md gap-xs p-md">
      <AppText variant="body-md">{suggestion.place_name}</AppText>
      <View className="flex-row items-center justify-between">
        <AppText variant="label-sm" color="muted">
          {suggestion.field}
        </AppText>
        <SuggestionStatusChip status={suggestion.status} />
      </View>
    </AppCard>
  );
}

export default function ProfileContributionsScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('reviews');

  const { data: reviewsRes, isPending: reviewsPending } = useUserReviews();
  const { data: votesRes, isPending: votesPending } = useUserThemeVotes();
  const { data: suggestionsRes, isPending: suggestionsPending } = useUserSuggestions();

  const reviews = reviewsRes?.data ?? [];
  const votes = votesRes?.data ?? [];
  const suggestions = suggestionsRes?.data ?? [];

  return (
    <AppScreen scroll>
      <View className="mb-lg flex-row items-center gap-md">
        <TouchableOpacity
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-full bg-surface-subtle"
        >
          <AppIcon Icon={IconArrowLeft} size="md" color="default" />
        </TouchableOpacity>
        <AppText variant="title-lg">Your Contributions</AppText>
      </View>

      <View className="mb-lg flex-row flex-wrap gap-sm">
        {TABS.map((t) => (
          <AppChip
            key={t.id}
            label={t.label}
            variant="filter"
            active={tab === t.id}
            onPress={() => setTab(t.id)}
          />
        ))}
      </View>

      {tab === 'reviews' &&
        (reviewsPending ? (
          <LoadingState label="Loading reviews..." />
        ) : reviews.length === 0 ? (
          <EmptyState title="No reviews yet" message="You haven't written any reviews yet." />
        ) : (
          reviews.map((r) => <ReviewRow key={r.id} review={r} />)
        ))}

      {tab === 'votes' &&
        (votesPending ? (
          <LoadingState label="Loading theme votes..." />
        ) : votes.length === 0 ? (
          <EmptyState title="No theme votes yet" message="You haven't voted on any themes yet." />
        ) : (
          votes.map((v) => <VoteRow key={v.id} vote={v} />)
        ))}

      {tab === 'edits' &&
        (suggestionsPending ? (
          <LoadingState label="Loading suggested edits..." />
        ) : suggestions.length === 0 ? (
          <EmptyState
            title="No suggested edits yet"
            message="You haven't suggested any edits yet."
          />
        ) : (
          suggestions.map((s) => <EditRow key={s.id} suggestion={s} />)
        ))}
    </AppScreen>
  );
}
