import React, { forwardRef, useImperativeHandle, useRef, useCallback } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { BottomSheetModal, BottomSheetBackdrop, BottomSheetScrollView } from '@gorhom/bottom-sheet';

import { AppText } from '@/components/primitives/AppText';
import { TransportCard } from '@/components/composed/TransportCard';
import { Colors } from '@/constants/colors';
import { useAppTheme } from '@/context/ThemeContext';
import { useStrategies } from '@/hooks/useTransport';
import type { TransportRequest, TransportStrategy } from '@/types/api';

interface TransportStrategySheetProps {
  request: TransportRequest | null;
}

export type TransportStrategySheetRef = {
  present: () => void;
  dismiss: () => void;
};

export const TransportStrategySheet = forwardRef<
  TransportStrategySheetRef,
  TransportStrategySheetProps
>(({ request }, ref) => {
  const sheetRef = useRef<BottomSheetModal>(null);
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];

  const [enabled, setEnabled] = React.useState(false);

  useImperativeHandle(ref, () => ({
    present: () => {
      setEnabled(true);
      sheetRef.current?.present();
    },
    dismiss: () => {
      sheetRef.current?.dismiss();
    },
  }));

  const { data, isPending } = useStrategies(
    request ?? { origin: {}, destinationPlaceId: '' },
    enabled && !!request,
  );

  const strategies: TransportStrategy[] = (data as any)?.data ?? [];

  const renderBackdrop = useCallback(
    (props: any) => (
      <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} opacity={0.5} />
    ),
    [],
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      index={0}
      snapPoints={['50%', '85%']}
      enablePanDownToClose
      backdropComponent={renderBackdrop}
      backgroundStyle={{ backgroundColor: palette.surface }}
      handleIndicatorStyle={{ backgroundColor: palette.onSurfaceMuted, width: 40 }}
    >
      <View className="flex-row items-center justify-between border-b border-surface-raised px-5 pb-4 pt-2">
        <AppText variant="title-md">Getting Here</AppText>
        <TouchableOpacity onPress={() => sheetRef.current?.dismiss()}>
          <AppText variant="body-sm" color="accent">
            Done
          </AppText>
        </TouchableOpacity>
      </View>

      <BottomSheetScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        {isPending ? (
          <View className="gap-3">
            {[1, 2, 3].map((i) => (
              <View key={i} className="h-20 rounded-xl bg-surface-subtle" />
            ))}
          </View>
        ) : strategies.length === 0 ? (
          <View className="mt-8 items-center gap-2 px-6">
            <AppText variant="title-sm">No Routes Found</AppText>
            <AppText variant="body-sm" color="muted">
              We couldn{"'"}t find transport routes to this location.
            </AppText>
          </View>
        ) : (
          <View className="gap-3">
            {strategies.map((strategy, index) => (
              <TransportCard
                key={index}
                strategy={strategy}
                label={index === 0 ? 'Best' : undefined}
              />
            ))}
          </View>
        )}
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
});

TransportStrategySheet.displayName = 'TransportStrategySheet';
