import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { View, TouchableOpacity, Alert } from 'react-native';
import {
  BottomSheetModal,
  BottomSheetBackdrop,
  BottomSheetScrollView,
  BottomSheetTextInput,
} from '@gorhom/bottom-sheet';
import * as Haptics from 'expo-haptics';
import { IconStar, IconStarFilled } from '@tabler/icons-react-native';

import { AppText } from '@/components/primitives/AppText';
import { AppIcon } from '@/components/primitives/AppIcon';
import { AppButton } from '@/components/primitives/AppButton';
import { Colors } from '@/constants/colors';
import { useAppTheme } from '@/context/ThemeContext';
import { useCreateReview, useUpdateReview, useMyReviewForPlace } from '@/hooks/useCommunity';

interface ReviewSheetProps {
  placeId: string;
  onClose: () => void;
}

export type ReviewSheetRef = {
  present: () => void;
  dismiss: () => void;
};

// NOTE: forwards a custom {present,dismiss} handle via useImperativeHandle
// rather than forwarding the ref straight to BottomSheetModal — forwarding
// directly doesn't reliably attach with this gorhom/bottom-sheet version,
// which silently no-ops .present() calls from the parent. Match this pattern
// for any new bottom sheet (see TransportStrategySheet, the original example
// of this working correctly).
export const ReviewSheet = forwardRef<ReviewSheetRef, ReviewSheetProps>(
  ({ placeId, onClose }, ref) => {
    const sheetRef = useRef<BottomSheetModal>(null);
    const { colorScheme } = useAppTheme();
    const palette = Colors[colorScheme];

    const [rating, setRating] = useState(0);
    // Review text is uncontrolled on purpose — a controlled `value` here
    // would re-render this whole sheet (star row, submit button, etc.) on
    // every keystroke, which is the thing that shows up as typing lag.
    // Nothing else needs the live value, only the final text on submit.
    const reviewTextRef = useRef('');
    const [inputResetKey, setInputResetKey] = useState(0);

    // A user can only have one review per place (DB-enforced) — check for an
    // existing one so this sheet can pre-fill and PATCH it instead of always
    // POSTing and hitting that conflict on a second submission.
    const { data: myReviewRes } = useMyReviewForPlace(placeId);
    const existingReview = myReviewRes?.data ?? null;
    const isEditing = !!existingReview;

    // Sync the form to whatever the server says the user's existing review
    // is, whenever that changes (first load, or after a background refetch
    // post-submit). `existingReview?.id` also doubles as the BottomSheetTextInput's
    // `key` below, forcing it to remount with the right defaultValue instead
    // of silently keeping stale uncontrolled text from before.
    useEffect(() => {
      setRating(existingReview?.rating ?? 0);
      reviewTextRef.current = existingReview?.review ?? '';
    }, [existingReview?.id, existingReview?.rating, existingReview?.review]);

    const { mutate: createMutate, isPending: isCreating } = useCreateReview();
    const { mutate: updateMutate, isPending: isUpdating } = useUpdateReview();
    const isPending = isCreating || isUpdating;

    useImperativeHandle(ref, () => ({
      present: () => sheetRef.current?.present(),
      dismiss: () => sheetRef.current?.dismiss(),
    }));

    const handleSave = () => {
      if (rating === 0) return;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      const body = { rating, review: reviewTextRef.current.trim() || undefined };
      // NOTE: reset+dismiss belongs in onSuccess, not onSettled — onSettled
      // fires on failure too (e.g. the backend's one-review-per-user-per-place
      // 400), which would close the sheet and clear the form as if the
      // review had actually been saved, with no visible sign anything failed.
      const onSuccess = () => {
        setRating(0);
        reviewTextRef.current = '';
        setInputResetKey((value) => value + 1);
        sheetRef.current?.dismiss();
      };
      const onError = (err: any) => {
        Alert.alert(
          isEditing ? 'Could not update review' : 'Could not submit review',
          err?.response?.data?.message ?? 'Something went wrong. Please try again.',
        );
      };

      if (isEditing) {
        updateMutate({ id: existingReview.id, placeId, body }, { onSuccess, onError });
      } else {
        createMutate({ placeId, body }, { onSuccess, onError });
      }
    };

    const renderBackdrop = useCallback(
      (props: any) => <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} />,
      [],
    );

    return (
      <BottomSheetModal
        ref={sheetRef}
        index={0}
        snapPoints={['70%']}
        keyboardBehavior="extend"
        keyboardBlurBehavior="restore"
        android_keyboardInputMode="adjustResize"
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: palette.surface }}
        handleIndicatorStyle={{ backgroundColor: palette.onSurfaceMuted }}
        onDismiss={onClose}
      >
        {/* BottomSheetScrollView (not BottomSheetView) so content that
            doesn't fit above the extended keyboard can scroll into view
            instead of overflowing behind it. */}
        <BottomSheetScrollView
          className="flex-1 px-lg py-md"
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="mb-lg">
            <AppText variant="title-lg">
              {isEditing ? 'Edit Your Review' : 'Write a Review'}
            </AppText>
          </View>

          <View className="mb-xl items-center">
            <View className="mb-md">
              <AppText variant="label-md">Tap to rate</AppText>
            </View>
            <View className="flex-row">
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                  key={star}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setRating(star);
                  }}
                  className="px-xs"
                >
                  <AppIcon
                    Icon={star <= rating ? IconStarFilled : IconStar}
                    size="lg"
                    color={star <= rating ? 'accent' : 'muted'}
                  />
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View className="mb-md flex-1">
            <BottomSheetTextInput
              // Keyed on the existing review so a remount happens (picking up
              // the fresh defaultValue) when it first loads — the input is
              // uncontrolled, so changing defaultValue after mount otherwise
              // wouldn't update the rendered text.
              key={(existingReview?.id ?? 'new') + ':' + inputResetKey}

              style={{
                flex: 1,
                minHeight: 120,
                backgroundColor: palette.surfaceSubtle,
                borderRadius: 16,
                padding: 16,
                color: palette.onSurface,
                fontFamily: 'Inter_400Regular',
                fontSize: 16,
                borderWidth: 1,
                borderColor: palette.outline,
              }}
              placeholder="Tell others about your experience... (optional)"
              placeholderTextColor={palette.onSurfaceMuted}
              multiline
              textAlignVertical="top"
              defaultValue={existingReview?.review ?? ''}
              onChangeText={(t) => {
                reviewTextRef.current = t;
              }}
            />
          </View>

          <View className="pb-lg">
            <AppButton
              variant="primary"
              size="lg"
              fullWidth
              onPress={handleSave}
              disabled={isPending || rating === 0}
            >
              {isPending
                ? isEditing
                  ? 'Updating...'
                  : 'Submitting...'
                : isEditing
                  ? 'Update Review'
                  : 'Submit Review'}
            </AppButton>
          </View>
        </BottomSheetScrollView>
      </BottomSheetModal>
    );
  },
);

ReviewSheet.displayName = 'ReviewSheet';
