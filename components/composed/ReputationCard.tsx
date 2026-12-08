import React from 'react';
import { View } from 'react-native';
import { IconAward, IconStar, IconFlame, IconCheck } from '@tabler/icons-react-native';

import { AppCard } from '@/components/primitives/AppCard';
import { AppText } from '@/components/primitives/AppText';
import { AppIcon } from '@/components/primitives/AppIcon';
import { SkeletonBox } from '@/components/primitives/SkeletonBox';
import { useReputation } from '@/hooks/useUser';

export function ReputationCard() {
  const { data: response, isLoading, isError } = useReputation();
  const rep = response?.data;

  if (isLoading) {
    return (
      <AppCard variant="outlined" className="p-md">
        <View className="mb-sm flex-row items-center justify-between">
          <View className="mb-xs">
            <SkeletonBox width={128} height={24} radius="md" />
          </View>
          <SkeletonBox width={48} height={24} radius="full" />
        </View>
        <View className="mt-md flex-row items-center justify-between">
          <SkeletonBox width={96} height={40} radius="md" />
          <SkeletonBox width={96} height={40} radius="md" />
        </View>
      </AppCard>
    );
  }

  if (isError || !rep) return null;

  const isVerified = rep.local_score > 500;
  const rankStr =
    rep.local_score > 1000 ? 'Expert' : rep.local_score > 100 ? 'Contributor' : 'Explorer';
  const IconRank =
    rep.local_score > 1000 ? IconFlame : rep.local_score > 100 ? IconStar : IconAward;

  return (
    <AppCard variant="outlined" className="p-md">
      <View className="mb-md flex-row items-center justify-between">
        <AppText variant="title-md">Reputation</AppText>
        {isVerified && (
          <View className="bg-accent/10 border-accent/20 flex-row items-center rounded-full border px-sm py-xs">
            <AppIcon Icon={IconCheck} size="sm" color="accent" />
            <View className="ml-xs">
              <AppText variant="label-sm" color="accent">
                Verified Local
              </AppText>
            </View>
          </View>
        )}
      </View>

      <View className="flex-row items-center justify-between">
        <View className="flex-1 items-center justify-center border-r border-surface-raised py-xs">
          <AppText variant="display" color="accent">
            {rep.local_score}
          </AppText>
          <View className="mt-xs">
            <AppText variant="body-sm" color="muted">
              Total Score
            </AppText>
          </View>
        </View>

        <View className="flex-1 items-center justify-center border-r border-surface-raised py-xs">
          <AppText variant="title-lg">{rep.contributions_count}</AppText>
          <AppText variant="body-sm" color="muted">
            Contributions
          </AppText>
        </View>

        <View className="flex-1 items-center justify-center py-xs">
          <AppIcon Icon={IconRank} size="lg" color="accent" />
          <View className="mt-xs">
            <AppText variant="label-sm" color="muted">
              {rankStr}
            </AppText>
          </View>
        </View>
      </View>
    </AppCard>
  );
}
