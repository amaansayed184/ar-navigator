import React, { forwardRef, useCallback, useImperativeHandle, useRef, useState } from 'react';
import { View, Alert } from 'react-native';
import { BottomSheetModal, BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet';
import * as Haptics from 'expo-haptics';

import { AppText } from '@/components/primitives/AppText';
import { AppButton } from '@/components/primitives/AppButton';
import { AppChip } from '@/components/primitives/AppChip';
import { Colors } from '@/constants/colors';
import { useAppTheme } from '@/context/ThemeContext';
import { useVoteTheme } from '@/hooks/useCommunity';
import { AppThemeIcon } from './ThemeIcon';
import type { Theme } from '@/types/api';

interface ThemeVoteSheetProps {
  placeId: string;
  theme: Theme | null;
  onClose: () => void;
}

export type ThemeVoteSheetRef = {
  present: () => void;
  dismiss: () => void;
};

const WEIGHTS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

// Triggered by tapping a theme chip on Place Detail — lets the user cast/adjust
// their own weighted vote (1-10) for how strongly this place fits that theme.
//
// NOTE: forwards a custom {present,dismiss} handle via useImperativeHandle
// rather than forwarding the ref straight to BottomSheetModal — see
// TransportStrategySheet for why (direct ref-forwarding silently no-ops
// .present() with this gorhom/bottom-sheet version).
export const ThemeVoteSheet = forwardRef<ThemeVoteSheetRef, ThemeVoteSheetProps>(
  ({ placeId, theme, onClose }, ref) => {
    const sheetRef = useRef<BottomSheetModal>(null);
    const { colorScheme } = useAppTheme();
    const palette = Colors[colorScheme];

    const [weight, setWeight] = useState(5);
    const { mutate, isPending } = useVoteTheme();

    useImperativeHandle(ref, () => ({
      present: () => sheetRef.current?.present(),
      dismiss: () => sheetRef.current?.dismiss(),
    }));

    const handleSave = () => {
      if (!theme) return;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      mutate(
        { placeId, body: { theme_id: theme.id, weight } },
        {
          // onSuccess, not onSettled — onSettled also fires on failure, which
          // would close the sheet as if the vote had actually been saved.
          onSuccess: () => sheetRef.current?.dismiss(),
          onError: (err: any) => {
            Alert.alert(
              'Could not cast vote',
              err?.response?.data?.message ?? 'Something went wrong. Please try again.',
            );
          },
        },
      );
    };

    const renderBackdrop = useCallback(
      (props: any) => <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} />,
      [],
    );

    return (
      <BottomSheetModal
        ref={sheetRef}
        index={0}
        snapPoints={['45%']}
        enableContentPanningGesture={false}
        enableHandlePanningGesture={false}
        enablePanDownToClose={false}
        handleComponent={null}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: palette.surface }}
        onDismiss={onClose}
      >
        <BottomSheetView className="flex-1 px-lg py-md pt-6">
          <View className="mb-lg flex-row items-center gap-sm">
            {theme && <AppThemeIcon slug={theme.slug || ''} size="md" color="accent" />}
            <AppText variant="title-lg">Vote for {theme?.name ?? 'this theme'}</AppText>
          </View>

          <View className="mb-md">
            <AppText variant="label-md" color="muted">
              How strongly does this place fit &quot;{theme?.name}&quot;?
            </AppText>
          </View>

          <View className="flex-row flex-wrap gap-sm">
            {WEIGHTS.map((w) => (
              <AppChip
                key={w}
                label={String(w)}
                variant="filter"
                active={weight === w}
                onPress={() => setWeight(w)}
              />
            ))}
          </View>

          <View className="mt-auto pb-lg pt-xl">
            <AppButton
              variant="primary"
              size="lg"
              fullWidth
              onPress={handleSave}
              disabled={isPending || !theme}
            >
              {isPending ? 'Saving...' : 'Cast Vote'}
            </AppButton>
          </View>
        </BottomSheetView>
      </BottomSheetModal>
    );
  },
);

ThemeVoteSheet.displayName = 'ThemeVoteSheet';
