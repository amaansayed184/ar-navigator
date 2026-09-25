import { useNavigation } from '@react-navigation/native';
import {
  isARSupportedOnDevice,
  requestRequiredPermissions,
  ViroARSceneNavigator,
} from '@reactvision/react-viro';
import {
  IconArrowLeft,
  IconArrowRight,
  IconRefresh,
  IconRotate,
  IconRotateClockwise,
} from '@tabler/icons-react-native';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArrivalCard, NavBottomCard, NavInstructionCard } from '@/components/composed/NavHud';
import { AppButton } from '@/components/primitives/AppButton';
import { AppText } from '@/components/primitives/AppText';
import { EmptyState } from '@/components/primitives/EmptyState';
import { Colors } from '@/constants/colors';
import { Theme } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { cameraToRoute, yawFromVectors } from '@/core/geo/arFrame';
import {
  computePlacement,
  gpsCorrection,
  rotateAbout,
  rotateY,
  yawCorrectionFromWalk,
  type RoutePlacement,
} from '@/core/geo/geoAlign';
import { toLocal } from '@/core/route/geo';
import { useLocation } from '@/hooks/useLocation';
import { useNavigationSession } from '@/hooks/useNavigationSession';
import { useWalkingRoute } from '@/hooks/useRoute';
import { arCamera, useArStore } from '@/store/arStore';
import { useLocationStore } from '@/store/locationStore';
import { useNavStore } from '@/store/navStore';
import { formatDistance } from '@/utils/format';

import { ArScene } from './ArScene.native';

type Support = 'checking' | 'ok' | 'unsupported' | 'no-camera';
type HeadingSource = 'compass' | 'manual (no compass)';

const DEG = Math.PI / 180;

/**
 * Version 2 — camera AR navigation (ViroReact: ARCore / ARKit).
 * Real: camera, 6-DoF tracking, ground detection. Route placed with GPS (position) + compass (north);
 * afterwards the AR tracker moves you along it precisely and GPS nudges out long-term drift.
 */
export default function ArNavigator() {
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];

  const loc = useLocation();
  const setDestination = useNavStore((s) => s.setDestination);
  const routeQ = useWalkingRoute();
  const destination = routeQ.destination;

  const placement = useArStore((s) => s.placement);
  const ground = useArStore((s) => s.ground);
  const tracking = useArStore((s) => s.tracking);
  const setAr = useArStore((s) => s.set);

  const session = useNavigationSession(routeQ.data, destination, !!placement);
  const { navRoute, engine, nav, nextStreet, pushPose } = session;

  const [support, setSupport] = useState<Support>('checking');
  const [headingSource, setHeadingSource] = useState<HeadingSource | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const flash = useCallback((text: string) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2500);
  }, []);

  // ---- device support + camera permission ----
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { isARSupported } = await isARSupportedOnDevice();
        if (!isARSupported) return !cancelled && setSupport('unsupported');
        const perms = await requestRequiredPermissions(['camera']);
        if (!cancelled) setSupport(perms.camera === false ? 'no-camera' : 'ok');
      } catch {
        if (!cancelled) setSupport('unsupported');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // full-screen: hide the tab bar while the AR view is up
  useEffect(() => {
    navigation.setOptions({ tabBarStyle: support === 'ok' ? { display: 'none' } : undefined });
    return () => navigation.setOptions({ tabBarStyle: undefined });
  }, [support, navigation]);

  // reset AR state when leaving / changing route
  useEffect(() => () => setAr({ placement: null, ground: null, render: null }), [navRoute, setAr]);

  // ---- data for the Viro scene ----
  useEffect(() => {
    if (!engine || !destination) return;
    setAr({
      render: {
        geometry: engine.geometry,
        progress: nav?.progressMeters ?? 0,
        nextVertex: (nav?.segmentIndex ?? 0) + 1,
        arrived: !!nav?.arrived,
        destName: destination.name,
        destDistance: nav ? formatDistance(nav.destinationDistance) : '',
      },
    });
  }, [engine, nav, destination, setAr]);

  // ---- AR camera → route-frame pose (10 Hz) once the route is placed ----
  useEffect(() => {
    if (!placement) return;
    const id = setInterval(() => {
      const p = useArStore.getState().placement;
      if (!p) return;
      const yaw = yawFromVectors(arCamera.forward, arCamera.up);
      const pose = cameraToRoute({ x: arCamera.position[0], z: arCamera.position[2] }, yaw, p);
      pushPose(pose.x, pose.z, pose.yaw, useLocationStore.getState().fix?.accuracy ?? null);
    }, 100);
    return () => clearInterval(id);
  }, [placement, pushPose]);

  // ---- keep the route glued to reality while walking ----
  // 1) position: gently pull towards GPS (≤ 0.4 m per fix, so the route never visibly jumps)
  // 2) direction: after ~15 m of walking, compare the AR-tracked walk with the GPS walk and
  //    rotate the route by half the difference (fixes a bad compass reading at start)
  useEffect(() => {
    if (!placement || !navRoute?.geoOrigin) return;
    const origin = navRoute.geoOrigin;
    let walkStart: { cam: { x: number; z: number }; gps: { x: number; z: number } } | null = null;
    return useLocationStore.subscribe((s, prev) => {
      if (!s.fix || s.fix === prev.fix) return;
      if (useArStore.getState().tracking !== 'normal') return; // AR pose unreliable → don't correct
      let p = useArStore.getState().placement;
      if (!p) return;
      const cam = { x: arCamera.position[0], z: arCamera.position[2] };
      const gps = toLocal(s.fix, origin);

      if (s.fix.accuracy <= 15) {
        if (!walkStart) walkStart = { cam, gps };
        const arDelta = rotateY({ x: cam.x - walkStart.cam.x, z: cam.z - walkStart.cam.z }, -p.yaw);
        const gpsDelta = { x: gps.x - walkStart.gps.x, z: gps.z - walkStart.gps.z };
        if (Math.hypot(arDelta.x, arDelta.z) >= 15) {
          const delta = yawCorrectionFromWalk(arDelta, gpsDelta);
          if (delta != null) {
            p = rotateAbout(p, cam, delta * 0.5);
            if (Math.abs(delta) > 3 * DEG) flash('Route aligned to your walking direction');
          }
          walkStart = { cam, gps };
        }
      }

      const yaw = yawFromVectors(arCamera.forward, arCamera.up);
      const predicted = cameraToRoute(cam, yaw, p);
      const shift = gpsCorrection(predicted, gps, s.fix.accuracy, p.yaw, 0.4);
      setAr({ placement: { ...p, x: p.x + shift.x, z: p.z + shift.z } });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!placement, navRoute, setAr]);

  /** Place (or re-place) the route: GPS gives position, the compass gives north. */
  const place = useCallback(() => {
    const fix = useLocationStore.getState().fix;
    const heading = useLocationStore.getState().heading;
    if (!engine || !navRoute?.geoOrigin) return;
    if (!fix) return flash('Waiting for GPS — go outdoors and try again');
    const user = toLocal(fix, navRoute.geoOrigin);
    const cam = { x: arCamera.position[0], z: arCamera.position[2] };
    const camYaw = yawFromVectors(arCamera.forward, arCamera.up);
    let next: RoutePlacement;
    if (heading != null) {
      next = computePlacement(cam, camYaw, heading * DEG, user);
      setHeadingSource('compass');
    } else {
      // no compass: assume the phone faces along the route (the user just saw it on the map)
      const g = engine.geometry;
      const t = g.pointAt(g.project(user).along + 10);
      const yaw = camYaw - Math.atan2(-(t.x - user.x), -(t.z - user.z));
      next = { ...computePlacement(cam, yaw, 0, user), yaw };
      setHeadingSource('manual (no compass)');
    }
    const floorY = ground ? ground[1] : arCamera.position[1] - 1.4;
    setAr({ placement: next, floorY });
  }, [engine, navRoute, ground, setAr, flash]);

  const rotate = (dir: 1 | -1) => {
    const p = useArStore.getState().placement;
    if (!p) return;
    setAr({
      placement: rotateAbout(
        p,
        { x: arCamera.position[0], z: arCamera.position[2] },
        dir * 5 * DEG,
      ),
    });
  };

  const exit = () => {
    setAr({ placement: null, ground: null });
    router.navigate('/');
  };

  // ---------------- render ----------------
  if (!destination) return null;
  if (support === 'checking') {
    return (
      <View
        className="flex-1 items-center justify-center gap-md"
        style={{ backgroundColor: palette.background }}
      >
        <ActivityIndicator color={palette.primary} />
        <AppText variant="body-sm" color="muted">
          Checking AR support…
        </AppText>
      </View>
    );
  }
  if (support !== 'ok') {
    return (
      <View className="flex-1" style={{ backgroundColor: palette.background }}>
        <EmptyState
          fullScreen
          title={
            support === 'no-camera'
              ? 'Camera permission needed'
              : 'AR is not supported on this phone'
          }
          message={
            support === 'no-camera'
              ? 'Allow camera access for AR Navigator in Settings, then try again.'
              : 'This device has no ARCore/ARKit support. Use 3D navigation instead.'
          }
          action={{
            label: 'Use 3D navigation',
            onPress: () => router.navigate('/(tabs)/navigate'),
          }}
        />
      </View>
    );
  }

  const bearing = nav ? nav.destinationBearing / DEG : 0;
  const showDirection = !!nav && !!placement && !nav.arrived && Math.abs(bearing) > 35;

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <ViroARSceneNavigator initialScene={{ scene: ArScene }} autofocus style={{ flex: 1 }} />

      {/* top: instruction + status */}
      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, gap: 8 }}
      >
        {placement && nav && !nav.arrived && <NavInstructionCard nav={nav} street={nextStreet} />}
        <View className="flex-row flex-wrap gap-sm">
          <Pill tone={tracking === 'normal' ? 'ok' : 'warn'} text={`AR tracking: ${tracking}`} />
          <Pill
            tone={loc.fix && loc.fix.accuracy <= 20 ? 'ok' : 'warn'}
            text={loc.fix ? `GPS ±${Math.round(loc.fix.accuracy)} m` : 'Waiting for GPS…'}
          />
          {headingSource && (
            <Pill
              tone={headingSource === 'compass' ? 'ok' : 'warn'}
              text={`Heading: ${headingSource}`}
            />
          )}
        </View>
        {!!toast && <Pill tone="warn" text={toast} />}
      </View>

      {/* destination direction when it's off to the side / behind */}
      {showDirection && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: '45%',
            [bearing > 0 ? 'right' : 'left']: 12,
            alignItems: bearing > 0 ? 'flex-end' : 'flex-start',
            gap: 6,
          }}
        >
          <View
            style={{
              width: 52,
              height: 52,
              borderRadius: 26,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: palette.error,
            }}
          >
            {bearing > 0 ? (
              <IconArrowRight size={28} color="#fff" />
            ) : (
              <IconArrowLeft size={28} color="#fff" />
            )}
          </View>
          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 4,
              borderRadius: Theme.radius.sm,
              backgroundColor: palette.surface,
            }}
          >
            <AppText variant="label-md">
              {Math.abs(bearing) > 120
                ? 'Destination behind you'
                : `Destination ${bearing > 0 ? 'right' : 'left'}`}{' '}
              · {formatDistance(nav!.destinationDistance)}
            </AppText>
          </View>
        </View>
      )}

      {/* bottom */}
      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 12, gap: 8 }}
      >
        {!placement ? (
          <View
            style={{
              padding: Theme.spacing.lg,
              gap: Theme.spacing.md,
              borderRadius: Theme.radius.xl,
              backgroundColor: palette.surface,
              borderWidth: 1,
              borderColor: palette.outline,
            }}
          >
            <AppText variant="title-sm">
              {ground ? 'Ground detected' : 'Point your phone at the ground'}
            </AppText>
            <AppText variant="body-sm" color="muted">
              {ground
                ? `Hold the phone up facing where you'll walk, then tap Start. It lines itself up more precisely after you walk ~15 m.`
                : 'Move the phone slowly so the camera can find the floor or pavement.'}
            </AppText>
            <View className="flex-row gap-sm">
              <AppButton
                fullWidth={false}
                onPress={place}
                disabled={!engine || !loc.fix}
                style={{ flex: 1 }}
              >
                {ground ? 'Start navigation' : 'Start anyway'}
              </AppButton>
              <AppButton variant="secondary" onPress={exit}>
                Cancel
              </AppButton>
            </View>
          </View>
        ) : (
          <>
            <View className="flex-row justify-end gap-sm">
              <RoundButton label="Rotate route left" onPress={() => rotate(1)}>
                <IconRotate size={20} color={palette.onSurface} />
              </RoundButton>
              <RoundButton
                label="Re-align"
                onPress={() => {
                  place();
                  flash('Re-aligned from GPS + compass');
                }}
              >
                <IconRefresh size={20} color={palette.onSurface} />
              </RoundButton>
              <RoundButton label="Rotate route right" onPress={() => rotate(-1)}>
                <IconRotateClockwise size={20} color={palette.onSurface} />
              </RoundButton>
            </View>
            {nav && (
              <NavBottomCard
                name={destination.name}
                nav={nav}
                accuracy={loc.fix?.accuracy ?? null}
                headingSource="compass"
                simulate={false}
                onEnd={exit}
              />
            )}
          </>
        )}
      </View>

      {nav?.arrived && placement && (
        <ArrivalCard
          name={destination.name}
          onDone={() => {
            setAr({ placement: null });
            setDestination(null);
            router.navigate('/');
          }}
          onRestart={() => {
            engine?.reset();
            setAr({ placement: null });
          }}
        />
      )}
    </View>
  );
}

function Pill({ text, tone }: { text: string; tone: 'ok' | 'warn' }) {
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: Theme.radius.full,
        backgroundColor: palette.surface,
        borderWidth: 1,
        borderColor: tone === 'ok' ? palette.success : palette.warning,
      }}
    >
      <AppText variant="label-sm" color={tone === 'ok' ? 'success' : 'accent'}>
        {text}
      </AppText>
    </View>
  );
}

function RoundButton({
  children,
  onPress,
  label,
}: {
  children: React.ReactNode;
  onPress: () => void;
  label: string;
}) {
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={label}
      style={{
        width: 46,
        height: 46,
        borderRadius: 23,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: palette.surface,
        borderWidth: 1,
        borderColor: palette.outline,
      }}
    >
      {children}
    </Pressable>
  );
}
