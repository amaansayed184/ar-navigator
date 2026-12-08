import React, { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';

import { AppScreen } from '@/components/primitives/AppScreen';
import { AppText } from '@/components/primitives/AppText';
import { AppButton } from '@/components/primitives/AppButton';
import { ThemePicker } from '@/components/composed/ThemePicker';
import { useSetThemeAffinity, useUpdatePreferences } from '@/hooks/useUser';

// First-run theme picking, shown once — the root layout's auth guard sends
// authenticated users here whenever user_preferences.onboarded_at is still
// NULL (see app/_layout.tsx), whether that's a brand-new signup (register.tsx
// also redirects here directly) or a returning user who never finished it.
export default function OnboardingScreen() {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);

  const setAffinity = useSetThemeAffinity();
  const updatePreferences = useUpdatePreferences();

  const toggle = (themeId: string) => {
    Haptics.selectionAsync();
    setSelected((prev) =>
      prev.includes(themeId) ? prev.filter((id) => id !== themeId) : [...prev, themeId],
    );
  };

  const markOnboarded = () =>
    updatePreferences.mutateAsync({ onboarded_at: new Date().toISOString() });

  const handleContinue = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await Promise.all([
      ...selected.map((themeId) => setAffinity.mutateAsync({ themeId, weight: 1 })),
      markOnboarded(),
    ]);
    router.replace('/(tabs)');
  };

  // Discards any in-progress selections rather than saving them — "skip"
  // means bailing on the step entirely, not a shortcut for "continue with
  // whatever's currently picked" (that's what "Continue anyway" is for).
  const handleSkip = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await markOnboarded();
    router.replace('/(tabs)');
  };

  const isSaving = setAffinity.isPending || updatePreferences.isPending;

  return (
    <AppScreen scroll safeArea>
      <View className="flex-1 gap-2xl pt-2xl">
        <View className="gap-sm">
          <AppText variant="title-lg">What kind of places do you love?</AppText>
          <AppText variant="body-md" color="muted">
            We&apos;ll use this to recommend spots you&apos;ll actually like.
          </AppText>
        </View>

        <ThemePicker selected={selected} onToggle={toggle} />

        <View className="flex-1" />

        <View className="items-center gap-md">
          {selected.length === 0 && (
            <AppText variant="label-md" color="muted">
              Pick a few to continue, or skip for now
            </AppText>
          )}
          <AppButton
            variant="primary"
            size="lg"
            fullWidth
            loading={isSaving}
            onPress={handleContinue}
          >
            {selected.length ? 'Continue' : 'Continue anyway'}
          </AppButton>
          <AppButton variant="ghost" size="sm" loading={isSaving} onPress={handleSkip}>
            Skip for now
          </AppButton>
        </View>
      </View>
    </AppScreen>
  );
}
