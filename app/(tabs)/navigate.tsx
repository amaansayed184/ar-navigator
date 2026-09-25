import { useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  ArrivalCard,
  DestinationLabelLayer,
  NavBottomCard,
  NavInstructionCard,
} from '@/components/composed/NavHud';
import { NoDestination } from '@/components/composed/NoDestination';
import { AppScreen } from '@/components/primitives/AppScreen';
import { AppText } from '@/components/primitives/AppText';
import { ErrorState } from '@/components/primitives/ErrorState';
import { Canvas3D } from '@/components/three/Canvas3D';
import { NavScene, type CameraMode, type ScreenPoint } from '@/components/three/NavScene';
import { Colors } from '@/constants/colors';
import { useAppTheme } from '@/context/ThemeContext';
import { useLocation } from '@/hooks/useLocation';
import { useNavigationSession } from '@/hooks/useNavigationSession';
import { useWalkingRoute } from '@/hooks/useRoute';
import { fetchOsmScene } from '@/services/osmScene';
import { useNavStore } from '@/store/navStore';

const CITY = {
  dark: {
    ground: '#171b24',
    roadMajor: '#3a4359',
    roadMinor: '#313950',
    path: '#2a3143',
    building: '#454f68',
    sky: '#0d0f12',
  },
  light: {
    ground: '#ebe6dc',
    roadMajor: '#ffffff',
    roadMinor: '#f7f4ee',
    path: '#ddd6ca',
    building: '#d6cfc3',
    sky: '#dfe6ee',
  },
} as const;

/**
 * Version 1 — passive 3D navigator (no camera). Replaces the Google map for turn-by-turn walking:
 * OSM city model + guiding track + turn signs + destination pin, following GPS + compass.
 */
export default function NavigateScreen() {
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];
  const city = CITY[colorScheme];

  const loc = useLocation();
  const setDestination = useNavStore((s) => s.setDestination);
  const routeQ = useWalkingRoute();
  const { destination } = routeQ;
  const session = useNavigationSession(routeQ.data, destination);
  const { navRoute, engine, nav, poseRef, simulate, setSimulate, headingSource, nextStreet } =
    session;

  const osm = useQuery({
    queryKey: ['osm-scene', navRoute?.id, navRoute?.geoOrigin?.lat, navRoute?.geoOrigin?.lng],
    queryFn: ({ signal }) => fetchOsmScene(routeQ.data!.coordinates, navRoute!.geoOrigin!, signal),
    enabled: !!navRoute?.geoOrigin && !!routeQ.data,
    staleTime: Infinity,
    retry: 1,
  });

  const [mode, setMode] = useState<CameraMode>('follow');
  // The label follows the destination ~10×/s; it lives in its own component so those updates
  // don't re-render this screen (and the whole 3D scene).
  const labelSetter = useRef<(p: ScreenPoint) => void>(() => {});
  const onDestinationScreen = useCallback((p: ScreenPoint) => labelSetter.current(p), []);
  const [status, setStatus] = useState<string | null>(null);

  // Full-screen while navigating: hide the tab bar (TabBar honours tabBarStyle.display = 'none').
  const active = !!nav && !!destination;
  useEffect(() => {
    navigation.setOptions({ tabBarStyle: active ? { display: 'none' } : undefined });
  }, [active, navigation]);

  // Auto-reroute when off route for a while (real GPS only).
  const offSince = useRef<number | null>(null);
  const lastReroute = useRef(0);
  useEffect(() => {
    if (!nav || simulate || nav.arrived) return;
    if (!nav.offRoute) {
      offSince.current = null;
      if (status === 'Rerouting…') setStatus(null);
      return;
    }
    const now = Date.now();
    offSince.current ??= now;
    if (now - offSince.current > 8000 && now - lastReroute.current > 20000) {
      lastReroute.current = now;
      setStatus('Rerouting…');
      routeQ.recalculate();
    }
  }, [nav, simulate, routeQ, status]);

  useEffect(() => {
    if (routeQ.data && status === 'Rerouting…') setStatus(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeQ.data]);

  if (!destination) {
    return (
      <AppScreen>
        <NoDestination mode="3D" />
      </AppScreen>
    );
  }

  if (routeQ.isError) {
    return (
      <AppScreen>
        <ErrorState
          fullScreen
          title="No route"
          message={(routeQ.error as Error).message}
          onRetry={() => void routeQ.refetch()}
        />
      </AppScreen>
    );
  }

  if (!engine || !navRoute) {
    return (
      <AppScreen>
        <View className="flex-1 items-center justify-center gap-md">
          <ActivityIndicator color={palette.primary} />
          <AppText variant="body-sm" color="muted">
            {routeQ.waitingForGps ? 'Waiting for your location…' : 'Preparing the 3D route…'}
          </AppText>
        </View>
      </AppScreen>
    );
  }

  const endNavigation = () => {
    setSimulate(false);
    router.navigate('/');
  };

  return (
    <View style={{ flex: 1, backgroundColor: city.sky }}>
      <Canvas3D
        camera={{ position: [0, 40, 60], fov: 55, near: 0.5, far: 2000 }}
        style={{ flex: 1 }}
      >
        <NavScene
          geometry={engine.geometry}
          nav={nav}
          poseRef={poseRef}
          osm={osm.data ?? null}
          mode={mode}
          accent={palette.primary}
          city={city}
          sky={city.sky}
          onDestinationScreen={onDestinationScreen}
        />
      </Canvas3D>

      <DestinationLabelLayer
        register={(fn) => (labelSetter.current = fn)}
        name={destination.name}
        distance={nav?.destinationDistance ?? null}
        hidden={!nav || nav.arrived}
      />

      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, gap: 8 }}
      >
        {nav && !nav.arrived && <NavInstructionCard nav={nav} street={nextStreet} />}
        {osm.isFetching && (
          <AppText variant="label-sm" color="muted">
            Loading streets & buildings…
          </AppText>
        )}
        {osm.isError && (
          <AppText variant="label-sm" color="muted">
            Map surroundings unavailable — showing the route only.
          </AppText>
        )}
      </View>

      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 12 }}
      >
        {nav && (
          <NavBottomCard
            name={destination.name}
            nav={nav}
            accuracy={loc.fix?.accuracy ?? null}
            headingSource={headingSource}
            simulate={simulate}
            // browser only: there's no real GPS to walk with on a desktop. On phones you just walk.
            onToggleSimulate={Platform.OS === 'web' ? () => setSimulate(!simulate) : undefined}
            mode={mode}
            onToggleMode={() => setMode(mode === 'follow' ? 'overview' : 'follow')}
            onEnd={endNavigation}
            status={status}
          />
        )}
      </View>

      {nav?.arrived && (
        <ArrivalCard
          name={destination.name}
          onDone={() => {
            setSimulate(false);
            setDestination(null);
            router.navigate('/');
          }}
          onRestart={() => {
            setSimulate(false);
            engine.reset();
            routeQ.recalculate();
          }}
        />
      )}
    </View>
  );
}
