# Tourism and AR Navigator

Expo mobile app for discovering food places, saving destinations, planning trips, and walking navigation in a 3D map or camera overlay.

This repository now contains the merged application from `ipd27-ar-app`. The earlier standalone navigator remains available in Git history.

## Stack

Expo SDK 58, React 19.3, React Native 0.88, Expo Router, NativeWind, TanStack Query, Zustand, Supabase authentication, React Three Fiber, and Skia. Exact versions are recorded in `package.json` and `package-lock.json`.

## Local setup

1. Install dependencies with `npm ci`.
2. Copy `.env.example` to `.env` and supply the existing project's Supabase URL and public anon key. Set a Google Maps SDK key for native map builds.
3. Start the tourism API separately on port 3000. Its backend source is maintained separately from this mobile repository. The app requires its `/api/v1` endpoints and authenticated access.
4. Run `npm run dev`. This uses the Windows-safe Metro startup script on port 8082.
5. Open the printed Expo URL on a phone on the same Wi-Fi. Use a development build if the installed Expo Go version does not support the configured SDK or native modules.

`EXPO_PUBLIC_API_URL=auto` derives the API hostname from the Expo server and adds `:3000/api/v1`. For a hosted API, set its complete base URL including `/api/v1`.

Mock location is enabled by default at D. J. Sanghvi College (19.1071, 72.8371). Keep it enabled for local demonstrations. Environment files and credentials must not be committed.

If Expo cannot open the app, confirm the Metro server is running on port 8082 and use the current Wi-Fi address, which can change. The first bundle after a cache reset takes longer. API health is exposed by the separate backend at `/health`.

## Main flows

- Explore: map, food categories, nearby places, and recommendations.
- Place details: photos, reviews, saved state, and **Get Here**, which opens the shared route preview.
- Saved places and itineraries: choose destinations and navigate through trip stops.
- Navigation: route preview, 3D walking guidance, and camera AR overlay.
- Authentication: sign in, registration, session restoration, and retryable connection errors.

Nearby lists are virtualized. Place and recommendation queries cancel superseded requests, reuse cached results, and limit transient retries. AI planning retains its longer request timeout.

## Development checks

```bash
npx tsc --noEmit
npx vitest run
npm run lint
```

Unit tests cover navigation calculations, routing helpers, destination conversion, authentication transport, food-query state, and query retry policy. Device testing is still needed for map gestures, camera permissions, and navigation performance.

## Source layout

- `app/`: routes, including `app/place/[id].tsx` and `app/nav/`.
- `screens/place/`: place details and actions.
- `components/`: UI, maps, 3D scene, and camera overlay.
- `hooks/`, `services/`, `store/`: cached fetching, API calls, and app state.
- `core/`: navigation calculations and supporting tests.
- `docs/ar/`: detailed navigation design documentation; dated snapshots describe the implementation at their stated date.
