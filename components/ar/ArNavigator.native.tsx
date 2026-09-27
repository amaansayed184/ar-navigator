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
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ArrivalCard, NavBottomCard, NavInstructionCard } from '@/components/composed/NavHud';
import { AppButton } from '@/components/primitives/AppButton';
import { AppText } from '@/components/primitives/AppText';
import { EmptyState } from '@/components/primitives/EmptyState';
import { Colors } from '@/constants/colors';
import { Theme } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import { fitYawFromTracks } from '@/core/geo/arCalibration';
import { cameraToRoute, routeToWorld, yawFromVectors } from '@/core/geo/arFrame';
import {
  computePlacement,
  gpsCorrection,
  rotateAbout,
  rotateY,
  type RoutePlacement,
} from '@/core/geo/geoAlign';
import { relativeBearing } from '@/core/nav/navigationEngine';
import { toLocal } from '@/core/route/geo';
import type { LatLng, Vec2 } from '@/core/route/types';
import { useAutoReroute } from '@/hooks/useAutoReroute';
import { useLocation } from '@/hooks/useLocation';
import { useNavigationSession } from '@/hooks/useNavigationSession';
import { useWalkingRoute } from '@/hooks/useRoute';
import {
  angleDiff,
  blendPlacement,
  geoQuality,
  headingFromEusQuaternion,
} from '@/core/geo/geospatial';
import {
  arCamera,
  arDiag,
  arSession,
  useArStore,
  type GeoApi,
  type GeoState,
} from '@/store/arStore';
import { useLocationStore } from '@/store/locationStore';
import { useNavStore } from '@/store/navStore';
import { formatDistance } from '@/utils/format';

import { ArScene } from './ArScene.native';

type Support = 'checking' | 'ok' | 'unsupported' | 'no-camera';
type HeadingSource = 'compass' | 'manual (no compass)' | 'Google positioning';

const DEG = Math.PI / 180;
/** Stable object — a new one each render would make Viro re-mount/re-diff the scene. */
const AR_SCENE = { scene: ArScene };

/** The camera view never needs to re-render with the HUD (it reads its data from the AR store). */
const ArView = memo(function ArView() {
  return (
    <ViroARSceneNavigator
      ref={(r) => {
        arSession.navigator =
          (r as unknown as { arSceneNavigator?: GeoApi } | null)?.arSceneNavigator ?? null;
      }}
      provider="arcore"
      // flat unlit arrows need none of these — they cost a lot of GPU on mid-range phones
      hdrEnabled={false}
      pbrEnabled={false}
      bloomEnabled={false}
      shadowsEnabled={false}
      multisamplingEnabled={false}
      initialScene={AR_SCENE}
      autofocus
      style={{ flex: 1 }}
    />
  );
});

const cameraSnapshot = () => ({
  x: arCamera.position[0],
  z: arCamera.position[2],
  yaw: yawFromVectors(arCamera.forward, arCamera.up),
});

/**
 * Version 2 — camera AR navigation (ViroReact: ARCore / ARKit).
 * Best case: Google ARCore Geospatial (camera matched against Street View) gives position + heading
 * to ~1–3 m / a few degrees and the ground height from terrain data. Otherwise the route is placed
 * with GPS (position) + compass (north) and refined from the walk; the AR tracker moves you along it.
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
  const [calibrated, setCalibrated] = useState(false);
  const calibratedRef = useRef(false);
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

  // reset AR state when the screen goes away
  useEffect(
    () => () =>
      setAr({
        placement: null,
        ground: null,
        render: null,
        groundTrusted: false,
        geo: { status: 'off', accuracy: null, yawAccuracy: null, error: null },
      }),
    [setAr],
  );

  // ---- Google Geospatial: camera matched against Street View → precise position + heading ----
  const geo = useArStore((s) => s.geo);
  const geoFix = useRef<{
    lat: number;
    lng: number;
    heading: number;
    cam: Vec2;
    camYaw: number;
    at: number;
  } | null>(null);
  const geoLocked = useRef(false);
  const originRef = useRef<LatLng | null>(null);
  originRef.current = navRoute?.geoOrigin ?? null;

  /** Route placement from the latest good Geospatial pose (null if none in the last 3 s). */
  const geoPlacement = useCallback((origin: LatLng): RoutePlacement | null => {
    const f = geoFix.current;
    if (!f || Date.now() - f.at > 3000) return null;
    return computePlacement(f.cam, f.camYaw, f.heading * DEG, toLocal(f, origin));
  }, []);

  const lockWithGoogle = useCallback(() => {
    geoLocked.current = true;
    calibratedRef.current = true;
    setCalibrated(true);
    setHeadingSource('Google positioning');
  }, []);

  useEffect(() => {
    if (support !== 'ok') return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const terrain = { id: null as string | null, at: 0, busy: false };
    const later = (fn: () => void, ms: number) => {
      if (!stopped) timer = setTimeout(fn, ms);
    };
    const setGeo = (patch: Partial<GeoState>) => {
      const cur = useArStore.getState().geo;
      const next = { ...cur, ...patch };
      if (
        next.status !== cur.status ||
        next.accuracy !== cur.accuracy ||
        next.yawAccuracy !== cur.yawAccuracy ||
        next.error !== cur.error
      )
        setAr({ geo: next });
    };

    const tick = async (api: GeoApi) => {
      const before = cameraSnapshot();
      const r = await api.getCameraGeospatialPose().catch(() => null);
      if (stopped) return;
      const pose = r?.success ? r.pose : undefined;
      arDiag.geoErr = pose ? '' : String(r?.error ?? 'no pose').slice(0, 60);
      if (!pose) {
        return setGeo({
          status: 'locating',
          accuracy: null,
          yawAccuracy: null,
          error: r?.error ? r.error.slice(0, 60) : null,
        });
      }
      const yawAcc = pose.orientationYawAccuracy ?? pose.headingAccuracy;
      const quality = geoQuality(pose.horizontalAccuracy, yawAcc);
      setGeo({
        status: quality,
        accuracy: Math.round(pose.horizontalAccuracy),
        yawAccuracy: Math.round(yawAcc),
        error: null,
      });
      if (quality !== 'good' || useArStore.getState().tracking !== 'normal') return;

      // the AR camera pose and the Geospatial pose must describe the same moment: skip samples
      // taken while the phone moved or turned quickly
      const after = cameraSnapshot();
      if (
        Math.hypot(after.x - before.x, after.z - before.z) > 0.3 ||
        Math.abs(angleDiff(before.yaw, after.yaw)) > 3 * DEG
      )
        return;
      geoFix.current = {
        lat: pose.latitude,
        lng: pose.longitude,
        heading: pose.quaternion ? headingFromEusQuaternion(pose.quaternion) : pose.heading,
        cam: { x: after.x, z: after.z },
        camYaw: after.yaw,
        at: Date.now(),
      };

      const origin = originRef.current;
      const p = useArStore.getState().placement;
      if (origin && p) {
        const target = geoPlacement(origin)!;
        if (!geoLocked.current) {
          lockWithGoogle();
          setAr({ placement: target });
          flash('Locked with Google positioning');
        } else {
          // keep refining, gliding (≤ 0.5 m/s, ≤ 1°/s) so the path never jumps
          setAr({ placement: blendPlacement(p, target, 0.25, 0.5 * DEG) });
        }
      }

      // ground height right under you from Google terrain data, refreshed every ~10 s
      if (!terrain.busy && Date.now() - terrain.at > 10000) {
        terrain.busy = true;
        terrain.at = Date.now();
        api
          .createTerrainAnchor(pose.latitude, pose.longitude, 0)
          .then((res) => {
            const y = res.success ? res.anchor?.position?.[1] : undefined;
            const camY = arCamera.position[1];
            if (y != null && y !== 0 && y <= camY - 0.5 && y >= camY - 2.3)
              setAr({ eyeHeight: camY - y, groundTrusted: true });
            if (res.anchor) {
              if (terrain.id) api.removeGeospatialAnchor(terrain.id);
              terrain.id = res.anchor.anchorId;
            }
          })
          .catch(() => undefined)
          .finally(() => {
            terrain.busy = false;
          });
      }
    };

    const loop = async (api: GeoApi) => {
      try {
        await tick(api);
      } catch {
        // keep polling
      }
      later(() => void loop(api), 500);
    };

    // ARCore can only answer "is Geospatial supported?" once its session is running, so wait for
    // camera poses first and re-ask a few times. Viro's check is also unreliable (it looks for
    // `com.google.android.geo.API_KEY`), so Geospatial is enabled anyway after that — real
    // problems then show up as errors from the pose requests.
    const openedAt = Date.now();
    let attempts = 0;
    const start = async () => {
      const api = arSession.navigator;
      if (!api) return later(() => void start(), 300);
      if (!arCamera.updatedAt && Date.now() - openedAt < 10000)
        return later(() => void start(), 500);
      let supported = false;
      let why: string | null = null;
      try {
        const st = await api.getGeospatialSetupStatus();
        supported = st.geospatialSupported;
        why = st.error ?? null;
      } catch (e) {
        why = (e as Error).message;
      }
      if (stopped) return;
      if (!supported && ++attempts < 8) {
        setGeo({ status: 'locating', error: 'starting ARCore…' });
        return later(() => void start(), 1500);
      }
      try {
        api.setGeospatialModeEnabled(true);
      } catch (e) {
        return setGeo({ status: 'unavailable', error: (e as Error).message.slice(0, 60) });
      }
      setGeo({ status: 'locating', error: supported ? null : (why?.slice(0, 60) ?? null) });
      void loop(api);
    };
    void start();

    return () => {
      stopped = true;
      clearTimeout(timer);
      if (terrain.id) arSession.navigator?.removeGeospatialAnchor(terrain.id);
    };
  }, [support, setAr, flash, geoPlacement, lockWithGoogle]);

  // off route for a while → re-plan from here (same as 3D)
  const rerouteStatus = useAutoReroute(nav, routeQ.recalculate, routeQ.data);

  // After a reroute keep the AR alignment: both route frames are north-aligned, so the placement
  // only has to move to where the new route's origin sits in the AR world.
  const prevOrigin = useRef<LatLng | null>(null);
  useEffect(() => {
    const next = navRoute?.geoOrigin ?? null;
    const old = prevOrigin.current;
    prevOrigin.current = next;
    const p = useArStore.getState().placement;
    if (!p || !old || !next || (old.lat === next.lat && old.lng === next.lng)) return;
    const w = routeToWorld(toLocal(next, old), p);
    setAr({ placement: { x: w.x, z: w.z, yaw: p.yaw } });
  }, [navRoute, setAr]);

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
        // 10 m steps: re-laying out the 3D text label every metre is costly
        destDistance: nav ? formatDistance(Math.round(nav.destinationDistance / 10) * 10) : '',
      },
    });
  }, [engine, nav, destination, setAr]);

  // ---- AR camera → route-frame pose (5 Hz) once the route is placed ----
  // Also keeps the path on the ground: floor = (smoothed) phone height − measured eye height, so it
  // follows slopes, steps and tracking drift instead of staying at the height it had at "Start".
  const placed = !!placement;
  useEffect(() => {
    if (!placed) return;
    let camY = arCamera.position[1];
    const id = setInterval(() => {
      const st = useArStore.getState();
      const p = st.placement;
      if (!p) return;
      camY += (arCamera.position[1] - camY) * 0.15; // ~1.5 s: ignores hand bobbing
      const target = camY - st.eyeHeight;
      const diff = target - st.floorY;
      if (Math.abs(diff) > 0.03) setAr({ floorY: st.floorY + Math.max(-0.1, Math.min(0.1, diff)) });
      const yaw = yawFromVectors(arCamera.forward, arCamera.up);
      const pose = cameraToRoute({ x: arCamera.position[0], z: arCamera.position[2] }, yaw, p);
      pushPose(pose.x, pose.z, pose.yaw, useLocationStore.getState().fix?.accuracy ?? null);
    }, 200);
    return () => clearInterval(id);
  }, [placed, pushPose, setAr]);

  // ---- keep the route glued to reality while walking ----
  // Direction: the compass at "Start" is only a first guess (phones held upright near cars and
  // gates are often 20–90° off). While you walk, the AR-tracked path is best-fitted to the GPS
  // path; the first lock (≥10 m) applies the full correction, later ones refine gently.
  // Position: gently pulled towards GPS (≤ 0.4 m per fix, so the route never visibly jumps).
  useEffect(() => {
    if (!placement || !navRoute?.geoOrigin) return;
    const origin = navRoute.geoOrigin;
    const samples: { cam: Vec2; gps: Vec2 }[] = [];
    return useLocationStore.subscribe((s, prev) => {
      if (!s.fix || s.fix === prev.fix) return;
      if (geoLocked.current) return; // Google positioning is far more precise than GPS + compass
      if (useArStore.getState().tracking !== 'normal') return; // AR pose unreliable → don't correct
      let p = useArStore.getState().placement;
      if (!p) return;
      const cam = { x: arCamera.position[0], z: arCamera.position[2] };
      const gps = toLocal(s.fix, origin);

      if (s.fix.accuracy <= 20) {
        const last = samples[samples.length - 1];
        if (!last || Math.hypot(cam.x - last.cam.x, cam.z - last.cam.z) >= 1)
          samples.push({ cam, gps });
        if (samples.length > 40) samples.shift();
        const pl = p;
        const arTrack = samples.map((x) =>
          rotateY({ x: x.cam.x - pl.x, z: x.cam.z - pl.z }, -pl.yaw),
        );
        const first = !calibratedRef.current;
        const fit = fitYawFromTracks(
          arTrack,
          samples.map((x) => x.gps),
          first ? 10 : 15,
        );
        if (fit && fit.rms < 6) {
          const apply = first ? fit.delta : Math.abs(fit.delta) < 25 * DEG ? fit.delta * 0.3 : 0;
          if (apply) p = rotateAbout(p, cam, apply);
          if (first) {
            calibratedRef.current = true;
            setCalibrated(true);
            flash('Direction locked from your walk');
          }
          samples.splice(0, Math.max(0, samples.length - 5)); // next fit uses the new walk
        }
      }

      const yaw = yawFromVectors(arCamera.forward, arCamera.up);
      const predicted = cameraToRoute(cam, yaw, p);
      const shift = gpsCorrection(predicted, gps, s.fix.accuracy, p.yaw, 0.4);
      setAr({ placement: { ...p, x: p.x + shift.x, z: p.z + shift.z } });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!placement, navRoute, setAr]);

  /**
   * Place (or re-place) the route: from Google positioning when it has a good fix, otherwise GPS
   * gives position and the compass gives north.
   */
  const place = useCallback(() => {
    const fix = useLocationStore.getState().fix;
    const heading = useLocationStore.getState().heading;
    if (!engine || !navRoute?.geoOrigin) return;
    const st = useArStore.getState();
    const floorY = st.groundTrusted || !ground ? arCamera.position[1] - st.eyeHeight : ground[1];
    const fromGoogle = geoPlacement(navRoute.geoOrigin);
    if (fromGoogle) {
      lockWithGoogle();
      setAr({ placement: fromGoogle, floorY });
      return;
    }
    geoLocked.current = false;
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
    calibratedRef.current = false;
    setCalibrated(false);
    setAr({ placement: next, floorY });
  }, [engine, navRoute, ground, setAr, flash, geoPlacement, lockWithGoogle]);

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

  // where the ROUTE is relative to where you face (not the straight line to a far destination)
  const pose = session.poseRef.current;
  let bearing = 0;
  if (engine && nav && pose && !nav.arrived) {
    const ahead = engine.geometry.pointAt(nav.progressMeters + 8);
    bearing =
      relativeBearing({ position: { x: pose.x, z: pose.z }, heading: pose.yaw }, ahead) / DEG;
  }
  const showDirection = !!nav && !!placement && !nav.arrived && Math.abs(bearing) > 40;

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <ArView />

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
          {geo.status !== 'off' && (
            <Pill
              tone={geo.status === 'good' ? 'ok' : 'warn'}
              text={
                geo.status === 'good'
                  ? `Google positioning ±${geo.accuracy} m`
                  : geo.status === 'locating'
                    ? `Google positioning: locating…${geo.accuracy != null ? ` ±${geo.accuracy} m` : ''}${geo.error ? ` (${geo.error})` : ''}`
                    : `Google positioning off (${geo.error})`
              }
            />
          )}
          {headingSource && (
            <Pill
              tone={headingSource === 'manual (no compass)' ? 'warn' : 'ok'}
              text={`Heading: ${headingSource}`}
            />
          )}
        </View>
        {!!placement && (
          <Pill
            tone={calibrated ? 'ok' : 'warn'}
            text={calibrated ? 'Direction locked' : 'Walk ~15 m straight to lock the direction'}
          />
        )}
        {!!rerouteStatus && <Pill tone="warn" text={rerouteStatus} />}
        {!!toast && <Pill tone="warn" text={toast} />}
        {__DEV__ && <DiagLine />}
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
              {Math.abs(bearing) > 140
                ? 'Turn around — the path is behind you'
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
              {geo.status === 'good'
                ? `Located by Google (±${geo.accuracy} m)`
                : geo.status === 'locating'
                  ? 'Locating with Google…'
                  : ground
                    ? 'Ground found'
                    : 'Finding the ground…'}
            </AppText>
            <AppText variant="body-sm" color="muted">
              {geo.status === 'good'
                ? 'Hold the phone up facing where you will walk and tap Start.'
                : geo.status === 'locating'
                  ? 'Point the camera at the buildings and street around you for a few seconds. You can start now: the path snaps into place once you are located.'
                  : ground
                    ? `Hold the phone up facing where you'll walk, then tap Start. It lines itself up more precisely after you walk ~15 m.`
                    : 'Hold the phone at chest height, tilted a little down. You can start right away — the path settles onto the ground as you walk.'}
            </AppText>
            <View className="flex-row gap-sm">
              <AppButton
                fullWidth={false}
                onPress={place}
                disabled={!engine || !loc.fix}
                style={{ flex: 1 }}
              >
                Start navigation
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

/**
 * Dev-only diagnostics: what the AR library actually delivers (camera events / pose polls /
 * tracking events / hit tests). Own 1 s timer, so it never re-renders the rest of the screen.
 */
const DiagLine = memo(function DiagLine() {
  const [text, setText] = useState('');
  useEffect(() => {
    let n = 0;
    let lastEvents = arDiag.camEvents;
    const id = setInterval(() => {
      const rate = arDiag.camEvents - lastEvents;
      lastEvents = arDiag.camEvents;
      const age = arCamera.updatedAt
        ? `${((Date.now() - arCamera.updatedAt) / 1000).toFixed(1)}s`
        : 'never';
      const p = arCamera.position.map((v) => v.toFixed(2)).join(',');
      const t =
        `camera ${rate}/s · age ${age} · pos ${p}
` +
        `track ev ${arDiag.trackEvents} (last ${arDiag.lastTrackState}) · ground hits ${arDiag.hitEvents}` +
        (arDiag.geoErr
          ? `
geo: ${arDiag.geoErr}`
          : '');
      setText(t);
      if (++n % 5 === 0) console.log('[AR diag]', t.replace(/\n/g, ' | '));
    }, 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
        backgroundColor: 'rgba(0,0,0,0.6)',
      }}
    >
      <Text style={{ color: '#fff', fontSize: 10 }}>{text}</Text>
    </View>
  );
});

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
