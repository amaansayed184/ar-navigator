import React, { forwardRef, useState, useImperativeHandle, useRef } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { BottomSheetModal, BottomSheetBackdrop, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/primitives/AppText';
import { AppButton } from '@/components/primitives/AppButton';
import { AppChip } from '@/components/primitives/AppChip';
import { AppSection } from '@/components/primitives/AppSection';
import { FilterChipGroup } from '@/components/composed/FilterChipGroup';
import { Colors } from '@/constants/colors';
import { useAppTheme } from '@/context/ThemeContext';

export interface FilterState {
  sort: string;
  category: string | null;
  priceLevel: number | null;
  amenities: string[];
}

interface FiltersSheetProps {
  initialFilters?: Partial<FilterState>;
  onApply: (filters: FilterState) => void;
}

const DEFAULT_FILTERS: FilterState = {
  sort: 'Recommended',
  category: null,
  priceLevel: null,
  amenities: [],
};

const SORT_OPTIONS = ['Recommended', 'Highest Rated', 'Nearest', 'Most Popular'];
const CATEGORY_OPTIONS = ['Restaurant', 'Cafe', 'Museum', 'Park', 'Transport', 'Shop'];
const AMENITY_OPTIONS = ['Family Friendly', 'Wheelchair Accessible', 'Verified', 'Hidden Gem'];
const PRICE_OPTIONS = [1, 2, 3, 4];

export type FiltersSheetRef = {
  present: () => void;
  dismiss: () => void;
};

export const FiltersSheet = forwardRef<FiltersSheetRef, FiltersSheetProps>(
  ({ initialFilters, onApply }, ref) => {
    const bottomSheetRef = useRef<BottomSheetModal>(null);
    const insets = useSafeAreaInsets();
    const { colorScheme } = useAppTheme();
    const palette = Colors[colorScheme];

    const [filters, setFilters] = useState<FilterState>({
      ...DEFAULT_FILTERS,
      ...initialFilters,
    });

    useImperativeHandle(ref, () => ({
      present: () => bottomSheetRef.current?.present(),
      dismiss: () => bottomSheetRef.current?.dismiss(),
    }));

    const handleApply = () => {
      onApply(filters);
      bottomSheetRef.current?.dismiss();
    };

    const handleReset = () => {
      setFilters(DEFAULT_FILTERS);
    };

    const toggleAmenity = (amenity: string) => {
      setFilters((prev) => ({
        ...prev,
        amenities: prev.amenities.includes(amenity)
          ? prev.amenities.filter((a) => a !== amenity)
          : [...prev.amenities, amenity],
      }));
    };

    const renderBackdrop = (props: any) => (
      <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} opacity={0.6} />
    );

    return (
      <BottomSheetModal
        ref={bottomSheetRef}
        index={0}
        snapPoints={['85%']}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: palette.background }}
        handleIndicatorStyle={{ backgroundColor: palette.outline }}
      >
        <View className="flex-1">
          {/* Header */}
          <View className="flex-row items-center justify-between border-b border-surface px-md pb-md pt-sm">
            <AppText variant="title-md">Filters</AppText>
            <TouchableOpacity onPress={handleReset}>
              <AppText variant="body-sm" color="accent">
                Reset
              </AppText>
            </TouchableOpacity>
          </View>

          <BottomSheetScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 80 }}>
            <View className="gap-xl p-md">
              <AppSection title="Sort By">
                <FilterChipGroup
                  options={SORT_OPTIONS}
                  selected={filters.sort}
                  onSelect={(val) => setFilters({ ...filters, sort: val || 'Recommended' })}
                  wrap
                />
              </AppSection>

              <AppSection title="Category">
                <FilterChipGroup
                  options={CATEGORY_OPTIONS}
                  selected={filters.category}
                  onSelect={(val) => setFilters({ ...filters, category: val })}
                  wrap
                />
              </AppSection>

              <AppSection title="Price Level">
                <View className="flex-row gap-2">
                  {PRICE_OPTIONS.map((level) => (
                    <AppChip
                      key={level}
                      label={'₹'.repeat(level)}
                      active={filters.priceLevel === level}
                      onPress={() =>
                        setFilters({
                          ...filters,
                          priceLevel: filters.priceLevel === level ? null : level,
                        })
                      }
                      variant="filter"
                    />
                  ))}
                </View>
              </AppSection>

              <AppSection title="Amenities">
                <View className="flex-row flex-wrap gap-2">
                  {AMENITY_OPTIONS.map((amenity) => (
                    <AppChip
                      key={amenity}
                      label={amenity}
                      active={filters.amenities.includes(amenity)}
                      onPress={() => toggleAmenity(amenity)}
                      variant="filter"
                    />
                  ))}
                </View>
              </AppSection>
            </View>
          </BottomSheetScrollView>

          {/* Footer Sticky Button */}
          <View
            className="absolute bottom-0 w-full border-t border-surface bg-background px-md pt-sm"
            style={{ paddingBottom: Math.max(insets.bottom, 16) }}
          >
            <AppButton variant="primary" fullWidth onPress={handleApply}>
              Show Results
            </AppButton>
          </View>
        </View>
      </BottomSheetModal>
    );
  },
);

FiltersSheet.displayName = 'FiltersSheet';
