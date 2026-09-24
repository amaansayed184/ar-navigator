import * as Location from 'expo-location';
import { useCallback, useEffect } from 'react';
import { Platform } from 'react-native';

import { useLocationStore } from '@/store/locationStore';

let subscriptions: { remove(): void }[] = [];
let starting = false;

/** Asks for permission (shows the OS prompt when needed) and starts GPS + compass watchers once. */
export async function startLocationTracking(): Promise<void> {
  const set = useLocationStore.getState().set;
  if (starting || subscriptions.length) return;
  starting = true;
  try {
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

    subscriptions.push(
      await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.BestForNavigation,
          timeInterval: 1000,
          distanceInterval: 0.5,
        },
        (pos) =>
          set({
            fix: {
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              accuracy: pos.coords.accuracy ?? 50,
              time: pos.timestamp,
            },
            error: null,
          }),
      ),
    );

    // The compass isn't available in web browsers through expo-location.
    if (Platform.OS !== 'web') {
      try {
        subscriptions.push(
          await Location.watchHeadingAsync((h) =>
            set({
              heading: h.trueHeading >= 0 ? h.trueHeading : h.magHeading,
              headingAccuracy: h.accuracy,
            }),
          ),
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

/** Starts tracking while the calling screen is mounted; returns the live location state + a retry. */
export function useLocation() {
  const state = useLocationStore();
  useEffect(() => {
    void startLocationTracking();
  }, []);
  const retry = useCallback(() => {
    stopLocationTracking();
    void startLocationTracking();
  }, []);
  return { ...state, retry };
}
