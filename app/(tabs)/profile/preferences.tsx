import React, { useEffect, useMemo, useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { IconArrowLeft } from '@tabler/icons-react-native';
import * as Haptics from 'expo-haptics';

import { AppScreen } from '@/components/primitives/AppScreen';
import { AppText } from '@/components/primitives/AppText';
import { AppButton } from '@/components/primitives/AppButton';
import { AppIcon } from '@/components/primitives/AppIcon';
import { ThemePicker } from '@/components/composed/ThemePicker';
import { useThemeAffinity, useSetThemeAffinity } from '@/hooks/useUser';

const SELECTED_THRESHOLD = 0.5;

export default function ProfilePreferencesScreen() {
  const router = useRouter();
  const { data: affinityRes, isPending } = useThemeAffinity();
  const setAffinity = useSetThemeAffinity();

  const savedThemeIds = useMemo(
    () =>
      (affinityRes?.data ?? [])
        .filter((a) => a.weight >= SELECTED_THRESHOLD)
        .map((a) => a.theme_id),
    [affinityRes],
  );

  const [selected, setSelected] = useState<string[]>([]);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);

  // Seed local selection once the saved state arrives — a plain useState
  // initializer can't do this since the query is still pending on first render.
  useEffect(() => {
    if (!isPending && !hasLoadedOnce) {
      setSelected(savedThemeIds);
      setHasLoadedOnce(true);
    }
  }, [isPending, hasLoadedOnce, savedThemeIds]);

  const toggle = (themeId: string) => {
    Haptics.selectionAsync();
    setSelected((prev) =>
      prev.includes(themeId) ? prev.filter((id) => id !== themeId) : [...prev, themeId],
    );
  };

  const handleSave = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const added = selected.filter((id) => !savedThemeIds.includes(id));
    const removed = savedThemeIds.filter((id) => !selected.includes(id));
    await Promise.all([
      ...added.map((themeId) => setAffinity.mutateAsync({ themeId, weight: 1 })),
      ...removed.map((themeId) => setAffinity.mutateAsync({ themeId, weight: 0 })),
    ]);
    router.back();
  };

  return (
    <AppScreen scroll>
      <View className="mb-lg flex-row items-center gap-md">
        <TouchableOpacity
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-full bg-surface-subtle"
        >
          <AppIcon Icon={IconArrowLeft} size="md" color="default" />
        </TouchableOpacity>
        <AppText variant="title-lg">Preferences</AppText>
      </View>

      <View className="mb-lg">
        <AppText variant="body-sm" color="muted">
          These help us recommend places you&apos;ll like.
        </AppText>
      </View>

      <ThemePicker selected={selected} onToggle={toggle} />

      <View className="mt-2xl">
        <AppButton
          variant="primary"
          size="lg"
          fullWidth
          loading={setAffinity.isPending}
          onPress={handleSave}
        >
          Save preferences
        </AppButton>
      </View>
    </AppScreen>
  );
}
