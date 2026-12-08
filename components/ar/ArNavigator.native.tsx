import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  IconArrowLeft,
  IconArrowRight,
  IconRotate,
  IconRotateClockwise,
} from '@tabler/icons-react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useNavigation, useRouter } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArrivalCard, NavBottomCard, NavInstructionCard } from '@/components/composed/NavHud';
import { AppText } from '@/components/primitives/AppText';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ErrorState } from '@/components/primitives/ErrorState';
import { Colors } from '@/constants/colors';
import { Theme } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { HeadingCalibrator, wrapAngle } from '@/core/ar/headingCalibration';
import { arrowsAhead, ARROW_SPACING, nextTurn } from '@/core/ar/pathArrows';
import type { RouteGeometry } from '@/core/route/geometry';
import { useAutoReroute } from '@/hooks/useAutoReroute';
import { useLocation } from '@/hooks/useLocation';
import { useNavigationSession } from '@/hooks/useNavigationSession';
import { useWalkingRoute } from '@/hooks/useRoute';
import { useLocationStore } from '@/store/locationStore';
import { useNavStore } from '@/store/navStore';
import { formatDistance } from '@/utils/format';

import { ArOverlay, type SensorSource } from './ArOverlay.native';

const DEG = Math.PI / 180;
/** typical height of a phone held in front of you while walking (metres) */
const EYE_HEIGHT = 1.4;
const EYE_KEY = 'ar.eyeHeight';

/** true bearing (radians, clockwise from north) of the route direction at `along` */
function routeBearing(g: RouteGeometry, along: number): number {
  const d = g.directionAt(Math.max(0, Math.min(g.total, along)));
  return Math.atan2(d.x, -d.z);
}

const SOURCE_LABEL: Record<SensorSource, string> = {
  'rotation-vector': 'Gyro + compass',
  'gravity+compass': 'Compass only (no gyroscope)',
  none: 'No motion sensor',
};

/** The camera preview never needs to re-render with the HUD. */
const Camera = memo(function Camera() {
  return <CameraView style={{ flex: 1 }} facing="back" animateShutter={false} />;
});

/**
 * Version 2 — camera AR navigation, sensor based (no ARCore): the camera preview with walking
 * arrows drawn on the street. Position = GPS (snapped to the route, predicted forward at walking
 * speed between fixes); direction = the phone's motion sensors, with the compass error learned
 * while you walk the route. Everything that moves per frame runs on the UI thread (see ArOverlay).
 */
export default function ArNavigator() {
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { colorScheme } = useAppTheme();
  const palette = Colors[colorScheme];

  const loc = useLocation();
  const setDestination = useNavStore((s) => s.setDestination);
  const nextStop = useNavStore((s) => s.nextStop);
  const nextStopName = useNavStore((s) => s.queue[0]?.name ?? null);
  const routeQ = useWalkingRoute();
  const destination = routeQ.destination;
  const session = useNavigationSession(routeQ.data, destination);
  const { engine, nav, nextStreet, poseRef, headingSource } = session;
  const rerouteStatus = useAutoReroute(nav, routeQ.recalculate, routeQ.data);

  const [permission, requestPermission] = useCameraPermissions();
  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) void requestPermission();
  }, [permission, requestPermission]);

  // full-screen: hide the tab bar while the camera is up
  const cameraOn = !!permission?.granted;
  useEffect(() => {
    navigation.setOptions({ tabBarStyle: cameraOn ? { display: 'none' } : undefined });
    return () => navigation.setOptions({ tabBarStyle: undefined });
  }, [cameraOn, navigation]);

  // ---- direction: where true north lies in the sensor frame ----
  // until learned: −declination (true vs magnetic north); then the value learned from your walk
  // (includes the declination and the local compass error); plus the rotate buttons' nudge.
  const declination = useLocationStore((s) => s.declination);
  const headingAccuracy = useLocationStore((s) => s.headingAccuracy);
  const [nudgeDeg, setNudgeDeg] = useState(0);
  const [eyeHeight, setEyeHeight] = useState(EYE_HEIGHT);
  useEffect(() => {
    AsyncStorage.getItem(EYE_KEY)
      .then((v) => {
        const n = Number(v);
        if (n >= 0.8 && n <= 2.2) setEyeHeight(n);
      })
      .catch(() => undefined);
  }, []);
  // Drag on the camera view to line the arrows up on the spot: left/right turns them (1° per 4 px),
  // up/down moves the ground (how high the phone is held). The height is remembered.
  const dragStart = useRef({ nudge: 0, eye: EYE_HEIGHT });
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .onBegin(() => {
          dragStart.current = { nudge: nudgeDeg, eye: eyeHeight };
        })
        .onUpdate((e) => {
          setNudgeDeg(Math.round(dragStart.current.nudge + e.translationX / 4));
          setEyeHeight(
            Math.round(
              Math.max(0.8, Math.min(2.2, dragStart.current.eye + e.translationY / 300)) * 100,
            ) / 100,
          );
        })
        .onEnd(() => {
          AsyncStorage.setItem(EYE_KEY, String(eyeHeight)).catch(() => undefined);
        }),
    [nudgeDeg, eyeHeight],
  );
  const [learned, setLearned] = useState<number | null>(null);
  const northBearing = (learned ?? -declination * DEG) + nudgeDeg * DEG;

  // latest orientation from the overlay (~4×/s)
  const [sensor, setSensor] = useState<{ heading: number; pitch: number; source: SensorSource }>({
    heading: 0,
    pitch: 0,
    source: 'none',
  });
  const calibrator = useRef(new HeadingCalibrator());
  const latest = useRef({ nav, g: engine?.geometry ?? null, learned });
  latest.current = { nav, g: engine?.geometry ?? null, learned };

  const onOrientation = useCallback((heading: number, pitch: number, source: SensorSource) => {
    setSensor((s) =>
      Math.abs(wrapAngle(s.heading - heading)) < DEG &&
      Math.abs(s.pitch - pitch) < DEG &&
      s.source === source
        ? s
        : { heading, pitch, source },
    );
    const { nav: n, g: geo, learned: cur } = latest.current;
    const fix = useLocationStore.getState().fix;
    const now = Date.now();
    // learn only while walking a straight, on-route stretch with the phone held up ahead
    const walking = !!fix && (fix.speed ?? 0) >= 0.6 && fix.accuracy <= 25;
    const onRoute = !!n && !n.arrived && !n.offRoute && n.instruction.maneuver !== 'to-start';
    const heldUp = pitch > -15 * DEG && pitch < 60 * DEG;
    if (!geo || !n || !walking || !onRoute || !heldUp) {
      calibrator.current.reset();
      return;
    }
    // Reference direction: the GPS direction of travel when the chip reports one (works on curves
    // and slightly off the path), otherwise the route bearing on a straight stretch.
    let here: number;
    if (fix.course != null && (fix.speed ?? 0) >= 0.8) {
      here = fix.course * DEG;
    } else {
      here = routeBearing(geo, n.progressMeters);
      const straight =
        Math.abs(wrapAngle(routeBearing(geo, n.progressMeters + 8) - here)) < 15 * DEG &&
        Math.abs(wrapAngle(routeBearing(geo, n.progressMeters - 4) - here)) < 15 * DEG;
      if (!straight) return;
    }
    // looking well away from the path (at a shop, behind you) isn't a sample
    if (cur != null && Math.abs(wrapAngle(heading - here - cur)) > 50 * DEG) return;
    calibrator.current.add(heading, here, now);
    const est = calibrator.current.estimate(now);
    if (est && (cur == null || Math.abs(wrapAngle(est.northBearing - cur)) > 1.5 * DEG)) {
      // move halfway each time: steady, no jumps
      setLearned(cur == null ? est.northBearing : cur + wrapAngle(est.northBearing - cur) / 2);
    }
  }, []);

  // ---- what the overlay draws (recomputed only when something visible changes) ----
  const g = engine?.geometry ?? null;
  const progress = nav?.progressMeters ?? 0;
  const arrived = !!nav?.arrived;
  const arrowSlot = Math.floor((progress + 1.5) / ARROW_SPACING);
  const arrows = useMemo(
    () => (g && !arrived ? arrowsAhead(g, progress) : []),
    // progress only matters through the arrow slot
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [g, arrowSlot, arrived],
  );
  const turnKey = Math.round(progress / 5);
  const turn = useMemo(() => {
    const t = g ? nextTurn(g, progress) : null;
    return t && t.distance <= 40 ? t : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g, turnKey]);
  const near = !!nav && nav.destinationDistance < 200;
  const destDistance = nav ? formatDistance(Math.round(nav.destinationDistance / 10) * 10) : '';
  const destMarker = useMemo(() => {
    const end = g ? g.points[g.points.length - 1]! : null;
    return end && destination && near
      ? { x: end.x, z: end.z, name: destination.name, distance: destDistance }
      : null;
  }, [g, destination, near, destDistance]);
  const pose = poseRef.current;

  // Predict where you'll be at the next GPS fix (~1 s) while walking the route, so the arrows
  // come towards you continuously instead of stepping once per fix.
  const fix = loc.fix;
  let userX = pose?.x ?? 0;
  let userZ = pose?.z ?? 0;
  if (pose && g && nav && !nav.offRoute && !nav.arrived && fix && (fix.speed ?? 0) > 0.5) {
    const d = g.directionAt(nav.progressMeters);
    const lead = Math.min(fix.speed!, 2) * 0.9;
    userX += d.x * lead;
    userZ += d.z * lead;
  }

  // ---------------- render ----------------
  if (!destination) return null;
  if (routeQ.isError && !routeQ.data) {
    return (
      <View style={{ flex: 1, backgroundColor: palette.background }}>
        <ErrorState
          fullScreen
          title="Could not load walking route"
          message="Check your connection and try again."
          onRetry={() => {
            void routeQ.refetch();
          }}
        />
      </View>
    );
  }
  if (!permission) {
    return (
      <View
        className="flex-1 items-center justify-center"
        style={{ backgroundColor: palette.background }}
      >
        <ActivityIndicator color={palette.primary} />
      </View>
    );
  }
  if (!permission.granted) {
    return (
      <View className="flex-1" style={{ backgroundColor: palette.background }}>
        <EmptyState
          fullScreen
          title="Camera permission needed"
          message="AR shows the walking arrows on the camera view. Allow camera access to use it."
          action={
            permission.canAskAgain
              ? { label: 'Allow camera', onPress: () => void requestPermission() }
              : { label: 'Use 3D navigation', onPress: () => router.push('/nav/navigate') }
          }
        />
      </View>
    );
  }

  // where the ROUTE is relative to where the camera faces (same sensors as the arrows)
  let bearing = 0;
  if (g && nav && pose && !nav.arrived && sensor.source !== 'none') {
    const ahead = g.pointAt(nav.progressMeters + 8);
    const trueBearing = Math.atan2(ahead.x - pose.x, -(ahead.z - pose.z));
    bearing = wrapAngle(trueBearing + northBearing - sensor.heading) / DEG;
  }
  const showDirection = !!nav && !nav.arrived && Math.abs(bearing) > 40;
  const compassPoor = headingAccuracy != null && headingAccuracy < 2; // Android reports 0–3

  const exit = () => router.navigate('/(tabs)/ar');

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <GestureDetector gesture={pan}>
        <View style={{ flex: 1 }}>
          <Camera />
          {pose && (
            <ArOverlay
              arrows={arrows}
              userX={userX}
              userZ={userZ}
              northBearing={northBearing}
              eyeHeight={eyeHeight}
              turn={turn}
              destination={destMarker}
              onOrientation={onOrientation}
            />
          )}
        </View>
      </GestureDetector>

      {/* top: instruction + status */}
      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, gap: 8 }}
      >
        {nav && !nav.arrived && <NavInstructionCard nav={nav} street={nextStreet} />}
        <View className="flex-row flex-wrap gap-sm">
          <Pill
            tone={loc.fix && loc.fix.accuracy <= 20 ? 'ok' : 'warn'}
            text={loc.fix ? `GPS ±${Math.round(loc.fix.accuracy)} m` : 'Waiting for GPS…'}
          />
          <Pill
            tone={learned != null ? 'ok' : 'warn'}
            text={
              learned != null
                ? 'Direction calibrated · drag to adjust'
                : 'Walk ahead to calibrate · or drag the arrows'
            }
          />
          {compassPoor && <Pill tone="warn" text="Compass weak: wave the phone in a figure 8" />}
          {!!rerouteStatus && <Pill tone="warn" text={rerouteStatus} />}
        </View>
        {/* live sensor readout — what the phone reports (for road testing) */}
        <View
          style={{
            alignSelf: 'flex-start',
            paddingHorizontal: 8,
            paddingVertical: 3,
            borderRadius: 6,
            backgroundColor: 'rgba(0,0,0,0.55)',
          }}
        >
          <Text style={{ color: '#fff', fontSize: 11 }}>
            {`${SOURCE_LABEL[sensor.source]} · heading ${Math.round(
              ((((sensor.heading - northBearing) / DEG) % 360) + 360) % 360,
            )}° · tilt ${Math.round(sensor.pitch / DEG)}° · correction ${Math.round(
              (northBearing + declination * DEG) / DEG,
            )}°`}
          </Text>
        </View>
      </View>

      {/* the path is off to the side / behind */}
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
              backgroundColor: palette.primary,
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
              {Math.abs(bearing) > 140
                ? 'Turn around: the path is behind you'
                : `The path is to your ${bearing > 0 ? 'right' : 'left'}`}
            </AppText>
          </View>
        </View>
      )}

      {/* bottom */}
      <View
        pointerEvents="box-none"
        style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 12, gap: 8 }}
      >
        <View className="flex-row items-center justify-end gap-sm">
          {(nudgeDeg !== 0 || eyeHeight !== EYE_HEIGHT) && (
            <Pressable
              onPress={() => {
                setNudgeDeg(0);
                setEyeHeight(EYE_HEIGHT);
                AsyncStorage.removeItem(EYE_KEY).catch(() => undefined);
              }}
              style={{
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: Theme.radius.full,
                backgroundColor: palette.surface,
              }}
            >
              <AppText variant="label-sm">{`${nudgeDeg > 0 ? '+' : ''}${nudgeDeg}° · ${eyeHeight.toFixed(2)} m · reset`}</AppText>
            </Pressable>
          )}
          <RoundButton label="Turn arrows left" onPress={() => setNudgeDeg((d) => d - 5)}>
            <IconRotate size={20} color={palette.onSurface} />
          </RoundButton>
          <RoundButton label="Turn arrows right" onPress={() => setNudgeDeg((d) => d + 5)}>
            <IconRotateClockwise size={20} color={palette.onSurface} />
          </RoundButton>
        </View>
        {nav ? (
          <NavBottomCard
            name={destination.name}
            nav={nav}
            accuracy={loc.fix?.accuracy ?? null}
            headingSource={headingSource}
            simulate={false}
            onEnd={exit}
          />
        ) : (
          <View
            className="flex-row items-center gap-sm"
            style={{
              padding: Theme.spacing.lg,
              borderRadius: Theme.radius.xl,
              backgroundColor: palette.surface,
            }}
          >
            <ActivityIndicator color={palette.primary} />
            <AppText variant="body-sm" color="muted">
              {routeQ.waitingForGps ? 'Waiting for GPS…' : 'Finding a walking route…'}
            </AppText>
          </View>
        )}
      </View>

      {nav?.arrived && (
        <ArrivalCard
          name={destination.name}
          nextName={nextStopName}
          onDone={() => {
            if (nextStop()) return; // the next leg starts from here
            setDestination(null);
            router.navigate('/(tabs)/ar');
          }}
          onRestart={() => engine?.reset()}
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
