import React, { type Ref } from 'react';

import { ReviewSheet, type ReviewSheetRef } from '@/components/composed/ReviewSheet';
import { ThemeVoteSheet, type ThemeVoteSheetRef } from '@/components/composed/ThemeVoteSheet';
import { SuggestEditSheet, type SuggestEditSheetRef } from '@/components/composed/SuggestEditSheet';
import type { Theme as ThemeModel } from '@/types/api';

interface PlaceSheetsProps {
  placeId: string;
  voteTheme: ThemeModel | null;
  onVoteThemeClose: () => void;
  reviewSheetRef: Ref<ReviewSheetRef>;
  themeVoteSheetRef: Ref<ThemeVoteSheetRef>;
  suggestEditSheetRef: Ref<SuggestEditSheetRef>;
}

export function PlaceSheets({
  placeId,
  voteTheme,
  onVoteThemeClose,
  reviewSheetRef,
  themeVoteSheetRef,
  suggestEditSheetRef,
}: PlaceSheetsProps) {
  return (
    <>
      {/* NOTE: onClose fires from BottomSheetModal's own onDismiss (swipe-down,
          backdrop tap, or a successful submit calling sheetRef.dismiss()
          internally) — it must only do local cleanup, never call .dismiss()
          itself. Calling dismiss() again while gorhom is already closing the
          sheet corrupts its internal state, so the sheet silently fails to
          re-open next time .present() is called. */}
      <ReviewSheet ref={reviewSheetRef} placeId={placeId} onClose={() => {}} />

      <ThemeVoteSheet
        ref={themeVoteSheetRef}
        placeId={placeId}
        theme={voteTheme}
        onClose={onVoteThemeClose}
      />

      <SuggestEditSheet ref={suggestEditSheetRef} placeId={placeId} onClose={() => {}} />
    </>
  );
}
