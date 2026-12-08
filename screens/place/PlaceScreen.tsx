import React, { useCallback, useRef } from 'react';
import { ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PlaceDetailSkeleton } from '@/components/composed/PlaceDetailSkeleton';
import { ErrorState } from '@/components/primitives/ErrorState';
import type { ReviewSheetRef } from '@/components/composed/ReviewSheet';
import type { ThemeVoteSheetRef } from '@/components/composed/ThemeVoteSheet';
import type { SuggestEditSheetRef } from '@/components/composed/SuggestEditSheet';

import { Colors } from '@/constants/colors';
import { Theme } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { useAuthStore } from '@/store/authStore';
import type { Theme as ThemeModel } from '@/types/api';

import { PlaceHero } from './components/PlaceHero';
import { PlaceHeaderCard } from './components/PlaceHeaderCard';
import { PlaceThemesSection } from './components/PlaceThemesSection';
import { PlaceAboutSection } from './components/PlaceAboutSection';
import { PlaceDetailsSection } from './components/PlaceDetailsSection';
import { PlaceFacilitiesSection } from './components/PlaceFacilitiesSection';
import { PlacePhotosSection } from './components/PlacePhotosSection';
import { PlaceReviewsSection } from './components/PlaceReviewsSection';
import { PlaceBottomBar } from './components/PlaceBottomBar';
import { PlaceBackButton } from './components/PlaceBackButton';
import { PlaceShareButton } from './components/PlaceShareButton';
import { PlaceSheets } from './components/PlaceSheets';
import { usePlaceScreenState } from './usePlaceScreenState';

export default function PlaceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  React.useEffect(() => {
    if (__DEV__) console.info('[PlaceOpen] detail route mounted', id);
  }, [id]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];
  const currentUserId = useAuthStore((s) => s.user?.id);

  const reviewSheetRef = useRef<ReviewSheetRef>(null);
  const themeVoteSheetRef = useRef<ThemeVoteSheetRef>(null);
  const suggestEditSheetRef = useRef<SuggestEditSheetRef>(null);

  const {
    isPending,
    isError,
    refetch,
    place,
    themes,
    facilities,
    mediaItems,
    reviews,
    heroImages,
    rating,
    reviewCount,
    visitDuration,
    areaLabel,
    isSaved,
    descriptionExpanded,
    setDescriptionExpanded,
    carouselIndex,
    setCarouselIndex,
    voteTheme,
    setVoteTheme,
    handleSaveToggle,
    handleNavigate,
  } = usePlaceScreenState(id);

  const handleThemePress = useCallback(
    (theme: ThemeModel) => {
      setVoteTheme(theme);
      themeVoteSheetRef.current?.present();
    },
    [setVoteTheme],
  );

  if (!id || isError || (!isPending && !place)) {
    return (
      <View style={{ flex: 1, backgroundColor: palette.background }}>
        <ErrorState
          fullScreen
          title="Could not open this place"
          message="The place details could not be loaded. Please try again."
          onRetry={
            id
              ? () => {
                  void refetch();
                }
              : undefined
          }
        />
        <PlaceBackButton topInset={insets.top} onPress={() => router.back()} />
      </View>
    );
  }

  if (isPending) {
    return (
      <View style={{ flex: 1, backgroundColor: palette.background }}>
        <PlaceDetailSkeleton />
        <PlaceBackButton topInset={insets.top} onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: palette.background }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 80 }}
      >
        <PlaceHero
          heroImages={heroImages}
          carouselIndex={carouselIndex}
          onSnapToItem={setCarouselIndex}
          palette={palette}
        />

        <View className="gap-2xl px-lg pb-xl" style={{ marginTop: -Theme.spacing['3xl'] }}>
          <PlaceHeaderCard
            place={place}
            rating={rating}
            reviewCount={reviewCount}
            areaLabel={areaLabel}
            visitDuration={visitDuration}
            isSaved={isSaved}
            onToggleSave={handleSaveToggle}
          />

          <PlaceThemesSection themes={themes} onThemePress={handleThemePress} />

          <PlaceAboutSection
            description={place.short_description}
            expanded={descriptionExpanded}
            onToggleExpanded={() => setDescriptionExpanded((v) => !v)}
          />

          <PlaceDetailsSection
            place={place}
            onSuggestEdit={() => suggestEditSheetRef.current?.present()}
          />

          <PlaceFacilitiesSection facilities={facilities} />

          <PlacePhotosSection mediaItems={mediaItems} />

          <PlaceReviewsSection
            reviews={reviews}
            placeId={id!}
            currentUserId={currentUserId}
            onWriteReview={() => reviewSheetRef.current?.present()}
          />
        </View>
      </ScrollView>

      <PlaceBackButton topInset={insets.top} onPress={() => router.back()} />
      <PlaceShareButton topInset={insets.top} placeId={id!} placeName={place.name} />

      <PlaceBottomBar bottomInset={insets.bottom} onGetHere={handleNavigate} />

      <PlaceSheets
        placeId={id!}
        voteTheme={voteTheme}
        onVoteThemeClose={() => setVoteTheme(null)}
        reviewSheetRef={reviewSheetRef}
        themeVoteSheetRef={themeVoteSheetRef}
        suggestEditSheetRef={suggestEditSheetRef}
      />
    </View>
  );
}
