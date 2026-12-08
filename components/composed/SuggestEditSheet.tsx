import React, { forwardRef, useCallback, useImperativeHandle, useRef, useState } from 'react';
import { View, Alert } from 'react-native';
import {
  BottomSheetModal,
  BottomSheetBackdrop,
  BottomSheetScrollView,
  BottomSheetTextInput,
} from '@gorhom/bottom-sheet';
import * as Haptics from 'expo-haptics';

import { AppText } from '@/components/primitives/AppText';
import { AppButton } from '@/components/primitives/AppButton';
import { AppChip } from '@/components/primitives/AppChip';
import { AppInput } from '@/components/primitives/AppInput';
import { Colors } from '@/constants/colors';
import { useAppTheme } from '@/context/ThemeContext';
import { useSuggestMetadata } from '@/hooks/useSuggestions';

interface SuggestEditSheetProps {
  placeId: string;
  onClose: () => void;
}

export type SuggestEditSheetRef = {
  present: () => void;
  dismiss: () => void;
};

// Field keys accepted by the backend (community/suggestions service's
// updateStatus allow-list) — freeform text value regardless of field type.
const SUGGESTABLE_FIELDS: { key: string; label: string }[] = [
  { key: 'best_visit_time', label: 'Best visit time' },
  { key: 'visit_duration_min', label: 'Min visit duration' },
  { key: 'visit_duration_max', label: 'Max visit duration' },
  { key: 'difficulty', label: 'Difficulty' },
  { key: 'noise_level', label: 'Noise level' },
  { key: 'hidden_gem', label: 'Hidden gem (true/false)' },
  { key: 'verified', label: 'Verified (true/false)' },
  { key: 'family_friendly', label: 'Family friendly (true/false)' },
  { key: 'wheelchair_accessible', label: 'Wheelchair accessible (true/false)' },
];

// Triggered by "Suggest an edit" on Place Detail — a generic field/value
// correction, reviewed by an admin before being applied (see backend's
// suggestions.updateStatus).
//
// NOTE: forwards a custom {present,dismiss} handle via useImperativeHandle
// rather than forwarding the ref straight to BottomSheetModal — see
// TransportStrategySheet for why (direct ref-forwarding silently no-ops
// .present() with this gorhom/bottom-sheet version).
export const SuggestEditSheet = forwardRef<SuggestEditSheetRef, SuggestEditSheetProps>(
  ({ placeId, onClose }, ref) => {
    const sheetRef = useRef<BottomSheetModal>(null);
    const { colorScheme } = useAppTheme();
    const palette = Colors[colorScheme];

    const [field, setField] = useState<string | null>(null);
    // Suggested value is uncontrolled on purpose — a controlled `value` here
    // re-renders this whole sheet (all 9 field chips included) on every
    // keystroke, which is what shows up as typing lag. The only thing the
    // rest of the UI actually needs to react to is whether the field is
    // empty or not (for the submit button), so track that as a boolean and
    // keep the live text in a ref, read only on submit.
    const valueRef = useRef('');
    const [hasValue, setHasValue] = useState(false);
    // Bumped after a successful submit to force-remount (and thus clear)
    // the uncontrolled AppInput, since there's no `value` prop to reset.
    const [inputKey, setInputKey] = useState(0);
    const { mutate, isPending } = useSuggestMetadata();

    useImperativeHandle(ref, () => ({
      present: () => sheetRef.current?.present(),
      dismiss: () => sheetRef.current?.dismiss(),
    }));

    const handleValueChange = (t: string) => {
      valueRef.current = t;
      const nonEmpty = t.trim().length > 0;
      setHasValue((prev) => (prev === nonEmpty ? prev : nonEmpty));
    };

    const handleSubmit = () => {
      const suggestedValue = valueRef.current.trim();
      if (!field || !suggestedValue) return;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      mutate(
        { placeId, body: { field, suggested_value: suggestedValue } },
        {
          // onSuccess, not onSettled — onSettled also fires on failure, which
          // would close the sheet and clear the form as if it had submitted
          // even when the request actually failed.
          onSuccess: () => {
            setField(null);
            valueRef.current = '';
            setHasValue(false);
            setInputKey((k) => k + 1);
            sheetRef.current?.dismiss();
          },
          onError: (err: any) => {
            Alert.alert(
              'Could not submit suggestion',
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
        snapPoints={['65%']}
        keyboardBehavior="extend"
        keyboardBlurBehavior="restore"
        android_keyboardInputMode="adjustResize"
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: palette.surface }}
        handleIndicatorStyle={{ backgroundColor: palette.onSurfaceMuted }}
        onDismiss={onClose}
      >
        {/* BottomSheetScrollView (not BottomSheetView) so content taller than
            the extended sheet — the chip grid plus the input plus the
            keyboard — can scroll into view instead of overflowing behind
            the keyboard. */}
        <BottomSheetScrollView
          className="flex-1 px-lg py-md"
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="mb-lg">
            <AppText variant="title-lg">Suggest an edit</AppText>
          </View>

          <View className="mb-sm">
            <AppText variant="label-md" color="muted">
              What would you like to correct?
            </AppText>
          </View>
          <View className="flex-row flex-wrap gap-sm">
            {SUGGESTABLE_FIELDS.map((f) => (
              <AppChip
                key={f.key}
                label={f.label}
                variant="filter"
                active={field === f.key}
                onPress={() => setField(f.key)}
              />
            ))}
          </View>

          <View className="mt-lg">
            <AppInput
              key={inputKey}
              label="Suggested value"
              placeholder="Enter the correct value"
              defaultValue=""
              onChangeText={handleValueChange}
              inputComponent={BottomSheetTextInput}
            />
          </View>

          <View className="mt-auto pb-lg pt-xl">
            <AppButton
              variant="primary"
              size="lg"
              fullWidth
              onPress={handleSubmit}
              disabled={isPending || !field || !hasValue}
            >
              {isPending ? 'Submitting...' : 'Submit Suggestion'}
            </AppButton>
          </View>
        </BottomSheetScrollView>
      </BottomSheetModal>
    );
  },
);

SuggestEditSheet.displayName = 'SuggestEditSheet';
