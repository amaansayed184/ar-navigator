import React, { forwardRef, useCallback, useImperativeHandle, useRef } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { BottomSheetModal, BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet';
import * as Haptics from 'expo-haptics';
import { IconWalk, IconBus, IconCar, IconCheck } from '@tabler/icons-react-native';

import { AppText } from '@/components/primitives/AppText';
import { AppIcon } from '@/components/primitives/AppIcon';
import { AppButton } from '@/components/primitives/AppButton';
import { Colors } from '@/constants/colors';
import { useAppTheme } from '@/context/ThemeContext';
import { UpsertPreferencesRequest } from '@/types/api';
import { useUpdatePreferences } from '@/hooks/useUser';

interface PreferencesSheetProps {
  currentPreferences: UpsertPreferencesRequest;
  onClose: () => void;
}

export type PreferencesSheetRef = {
  present: () => void;
  dismiss: () => void;
};

const BUDGETS = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Medium' },
  { id: 'high', label: 'High' },
  { id: 'luxury', label: 'Luxury' },
] as const;

// NOTE: forwards a custom {present,dismiss} handle via useImperativeHandle
// rather than forwarding the ref straight to BottomSheetModal — see
// TransportStrategySheet for why (direct ref-forwarding silently no-ops
// .present() with this gorhom/bottom-sheet version).
export const PreferencesSheet = forwardRef<PreferencesSheetRef, PreferencesSheetProps>(
  ({ currentPreferences, onClose }, ref) => {
    const sheetRef = useRef<BottomSheetModal>(null);
    const { colorScheme } = useAppTheme();
    const palette = Colors[colorScheme];

    const [budget, setBudget] = React.useState<UpsertPreferencesRequest['budget_level']>(
      currentPreferences.budget_level || 'medium',
    );
    const [transport, setTransport] = React.useState<
      UpsertPreferencesRequest['preferred_transport']
    >(currentPreferences.preferred_transport || 'transit');

    useImperativeHandle(ref, () => ({
      present: () => sheetRef.current?.present(),
      dismiss: () => sheetRef.current?.dismiss(),
    }));

    // Sync state if props change when opening
    React.useEffect(() => {
      setBudget(currentPreferences.budget_level || 'medium');
      setTransport(currentPreferences.preferred_transport || 'transit');
    }, [currentPreferences]);

    const { mutate, isPending } = useUpdatePreferences();

    const handleSave = () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      mutate(
        {
          budget_level: budget,
          preferred_transport: transport,
          walking_limit_minutes: currentPreferences.walking_limit_minutes, // Keep existing
        },
        {
          onSettled: () => onClose(),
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
        snapPoints={['55%']}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: palette.surface }}
        handleIndicatorStyle={{ backgroundColor: palette.onSurfaceMuted }}
        onDismiss={onClose}
      >
        <BottomSheetView className="flex-1 px-lg py-md">
          <View className="mb-lg">
            <AppText variant="title-lg">Update Preferences</AppText>
          </View>

          {/* Budget Level */}
          <View className="mb-xl">
            <View className="mb-sm">
              <AppText variant="label-md">Budget Level</AppText>
            </View>
            <View className="flex-row items-center rounded-xl border border-surface-raised bg-surface-subtle p-xs">
              {BUDGETS.map((level) => {
                const isActive = budget === level.id;
                return (
                  <TouchableOpacity
                    key={level.id}
                    className={`flex-1 items-center justify-center rounded-lg py-sm ${isActive ? 'bg-surface shadow-sm' : ''}`}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setBudget(level.id);
                    }}
                  >
                    <AppText variant="label-md" color={isActive ? 'default' : 'muted'}>
                      {level.label}
                    </AppText>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Transport Mode */}
          <View className="mb-xl">
            <View className="mb-sm">
              <AppText variant="label-md">Preferred Transport</AppText>
            </View>
            <View className="gap-sm">
              {[
                { id: 'walk', label: 'Walking', icon: IconWalk },
                { id: 'transit', label: 'Public Transit', icon: IconBus },
                { id: 'drive', label: 'Driving / Taxi', icon: IconCar },
              ].map((mode) => {
                const isActive = transport === mode.id;
                return (
                  <TouchableOpacity
                    key={mode.id}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setTransport(mode.id as any);
                    }}
                    className={`flex-row items-center justify-between rounded-xl border p-md ${isActive ? 'border-accent bg-accent/5' : 'border-surface-raised bg-surface-subtle'}`}
                  >
                    <View className="flex-row items-center">
                      <AppIcon Icon={mode.icon} size="md" color={isActive ? 'accent' : 'muted'} />
                      <View className="ml-md">
                        <AppText variant="body-md" color={isActive ? 'default' : 'muted'}>
                          {mode.label}
                        </AppText>
                      </View>
                    </View>
                    {isActive && <AppIcon Icon={IconCheck} size="sm" color="accent" />}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View className="mt-auto pb-lg">
            <AppButton
              variant="primary"
              size="lg"
              fullWidth
              onPress={handleSave}
              disabled={isPending}
            >
              {isPending ? 'Saving...' : 'Save Preferences'}
            </AppButton>
          </View>
        </BottomSheetView>
      </BottomSheetModal>
    );
  },
);

PreferencesSheet.displayName = 'PreferencesSheet';
