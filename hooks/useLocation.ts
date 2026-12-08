import * as Location from 'expo-location';
import { useCallback, useEffect } from 'react';
import { Platform } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { useLocationStore } from '@/store/locationStore';

/**
 * Test mode (`EXPO_PUBLIC_MOCK_LOCATION=true`, same switch as the Explore tab): the position is
 * pinned to the mock coordinates instead of GPS; the compass still runs so the 3D / AR views turn.
 */
const MOCK = process.env.EXPO_PUBLIC_MOCK_LOCATION === 'true';
const MOCK_POINT = {
  lat: Number(process.env.EXPO_PUBLIC_MOCK_LAT ?? 19.1071),
  lng: Number(process.env.EXPO_PUBLIC_MOCK_LNG ?? 72.8371),
};

let subscriptions: { remove(): void }[] = [];
let starting = false;
let lastHeadingAt = 0;

/** Asks for permission (shows the OS prompt when needed) and starts GPS + compass watchers once. */
export async function startLocationTracking(): Promise<void> {
  const set = useLocationStore.getState().set;
  if (starting || subscriptions.length) return;
  starting = true;
  try {
    if (MOCK) {
      set({
        permission: 'granted',
        error: null,
        fix: { ...MOCK_POINT, accuracy: 5, time: Date.now(), speed: null, course: null },
      });
    } else {
      const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        set({
          permission: 'denied',
          error: canAskAgain
            ? 'Location permission is needed to find a route from where you are.'
            : 'Location is blocked for this app. Enable it in Settings → Apps → Permissions → Location.',
        });
        return;
      }
      set({ permission: 'granted', error: null });

      // start from the phone's last known position (instant) while GPS warms up
      const last = await Location.getLastKnownPositionAsync({ maxAge: 2 * 60_000 }).catch(
        () => null,
      );
      if (last && !useLocationStore.getState().fix) {
        set({
          fix: {
            lat: last.coords.latitude,
            lng: last.coords.longitude,
            accuracy: Math.max(last.coords.accuracy ?? 50, 30.5), // never precise enough to freeze a route origin
            time: last.timestamp,
            speed: null,
            course: null,
          },
        });
      }

      subscriptions.push(
        await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.BestForNavigation,
            timeInterval: 1000,
            // 0 = a fix every second even when standing still, so accuracy can improve before you move
            distanceInterval: 0,
          },
          (pos) =>
            set({
              fix: {
                lat: pos.coords.latitude,
                lng: pos.coords.longitude,
                accuracy: pos.coords.accuracy ?? 50,
                time: pos.timestamp,
                speed: pos.coords.speed != null && pos.coords.speed >= 0 ? pos.coords.speed : null,
                course:
                  pos.coords.heading != null && pos.coords.heading >= 0 ? pos.coords.heading : null,
              },
              error: null,
            }),
        ),
      );
    }

    // The compass isn't available in web browsers through expo-location.
    if (Platform.OS !== 'web') {
      try {
        subscriptions.push(
          await Location.watchHeadingAsync((h) => {
            // the sensor fires dozens of times a second; only publish meaningful changes (≤ 10 Hz)
            const heading = h.trueHeading >= 0 ? h.trueHeading : h.magHeading;
            const now = Date.now();
            const prev = useLocationStore.getState().heading;
            const delta = prev == null ? 360 : Math.abs(((heading - prev + 540) % 360) - 180);
            if (now - lastHeadingAt < 100 || delta < 1) return;
            lastHeadingAt = now;
            const declination =
              h.trueHeading >= 0 ? ((h.trueHeading - h.magHeading + 540) % 360) - 180 : 0;
            set({ heading, headingAccuracy: h.accuracy, declination });
          }),
        );
      } catch {
        // no magnetometer — navigation still works, heading falls back to direction of travel
      }
    }
  } catch (e) {
    set({ error: `Could not start location: ${(e as Error).message}` });
  } finally {
    starting = false;
  }
}

export function stopLocationTracking(): void {
  subscriptions.forEach((s) => s.remove());
  subscriptions = [];
}

/**
 * Starts tracking while the calling screen is mounted; returns GPS state + a retry.
 * Deliberately does NOT subscribe to the compass (it changes many times a second) — code that needs
 * the heading reads `useLocationStore.getState().heading` or subscribes itself.
 */
export function useLocation() {
  const state = useLocationStore(
    useShallow((s) => ({ permission: s.permission, fix: s.fix, error: s.error })),
  );
  useEffect(() => {
    void startLocationTracking();
  }, []);
  const retry = useCallback(() => {
    stopLocationTracking();
    void startLocationTracking();
  }, []);
  return { ...state, retry };
}
