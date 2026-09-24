import {
  IconAugmentedReality,
  IconChevronLeft,
  IconCube3dSphere,
  IconRefresh,
  IconWalk,
} from '@tabler/icons-react-native';
import { Redirect, useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LocationStatus } from '@/components/composed/LocationStatus';
import { RouteMap } from '@/components/composed/RouteMap';
import { StepRow } from '@/components/composed/StepRow';
import { AppButton } from '@/components/primitives/AppButton';
import { AppIcon } from '@/components/primitives/AppIcon';
import { AppText } from '@/components/primitives/AppText';
import { ErrorState } from '@/components/primitives/ErrorState';
import { Colors } from '@/constants/colors';
import { Theme } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { useLocation } from '@/hooks/useLocation';
import { useWalkingRoute } from '@/hooks/useRoute';
import { formatDistance, formatDuration } from '@/utils/format';

/** Route preview: OSM overview map + summary + turn-by-turn steps, then choose 3D or AR. */
export default function RoutePreviewScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];
  const loc = useLocation();
  const {
    data: route,
    isLoading,
    isError,
    error,
    refetch,
    destination,
    origin,
    waitingForGps,
    recalculate,
  } = useWalkingRoute();

  if (!destination) return <Redirect href="/" />;

  return (
    <View style={{ flex: 1, backgroundColor: palette.background }}>
      <View style={{ height: '42%' }}>
        <RouteMap
          route={route?.coordinates ?? null}
          origin={origin}
          destination={{ lat: destination.latitude, lng: destination.longitude }}
          user={loc.fix ? { lat: loc.fix.lat, lng: loc.fix.lng, accuracy: loc.fix.accuracy } : null}
          dark={colorScheme === 'dark'}
          color={palette.primary}
        />
        <Pressable
          onPress={() => router.back()}
          accessibilityLabel="Back"
          style={{
            position: 'absolute',
            top: insets.top + 8,
            left: 16,
            width: 42,
            height: 42,
            borderRadius: 21,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: palette.surface,
            ...Theme.shadows[colorScheme].md,
          }}
        >
          <AppIcon Icon={IconChevronLeft} />
        </Pressable>
      </View>

      <View
        style={{
          flex: 1,
          marginTop: -24,
          borderTopLeftRadius: Theme.radius.xl,
          borderTopRightRadius: Theme.radius.xl,
          backgroundColor: palette.surface,
          overflow: 'hidden',
        }}
      >
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24, gap: 16 }}
        >
          <View className="gap-xs">
            <AppText variant="title-md" numberOfLines={2}>
              {destination.name}
            </AppText>
            {!!destination.address && (
              <AppText variant="body-sm" color="muted" numberOfLines={2}>
                {destination.address}
              </AppText>
            )}
          </View>

          {waitingForGps ? (
            <View className="gap-sm">
              <LocationStatus
                permission={loc.permission}
                accuracy={loc.fix?.accuracy ?? null}
                error={loc.error}
                onRetry={loc.retry}
              />
              <AppText variant="body-sm" color="muted">
                Waiting for your location to plan the walking route…
              </AppText>
            </View>
          ) : isLoading ? (
            <View className="flex-row items-center gap-sm py-md">
              <ActivityIndicator color={palette.primary} />
              <AppText variant="body-sm" color="muted">
                Finding a walking route…
              </AppText>
            </View>
          ) : isError ? (
            <ErrorState
              title="No route"
              message={(error as Error).message}
              onRetry={() => void refetch()}
            />
          ) : route ? (
            <>
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-sm">
                  <AppIcon Icon={IconWalk} color="accent" />
                  <AppText variant="title-sm" color="accent">
                    {formatDuration(route.durationSeconds)}
                  </AppText>
                  <AppText variant="body-md" color="muted">
                    · {formatDistance(route.distanceMeters)}
                  </AppText>
                </View>
                <Pressable
                  onPress={recalculate}
                  hitSlop={8}
                  accessibilityLabel="Recalculate from here"
                >
                  <AppIcon Icon={IconRefresh} size="sm" color="muted" />
                </Pressable>
              </View>

              <View className="gap-sm">
                <AppButton
                  fullWidth
                  size="lg"
                  leftIcon={<IconCube3dSphere size={20} color={palette.onPrimary} />}
                  onPress={() => router.navigate('/(tabs)/navigate')}
                >
                  Start 3D navigation
                </AppButton>
                <AppButton
                  fullWidth
                  size="lg"
                  variant="secondary"
                  leftIcon={<IconAugmentedReality size={20} color={palette.onSurface} />}
                  onPress={() => router.navigate('/(tabs)/ar')}
                >
                  Navigate with AR camera
                </AppButton>
              </View>

              <View className="gap-md pt-sm">
                <AppText variant="title-sm">Steps</AppText>
                <View>
                  {route.steps.map((s, i) => (
                    <StepRow key={i} step={s} last={i === route.steps.length - 1} />
                  ))}
                </View>
                <AppText variant="label-sm" color="muted">
                  Walking route · {route.provider} · map © OpenStreetMap contributors
                </AppText>
              </View>
            </>
          ) : null}
        </ScrollView>
      </View>
    </View>
  );
}
