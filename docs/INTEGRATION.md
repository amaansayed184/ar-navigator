# Bringing AR Navigator into IPD-27 (`mobile-app`)

Nothing here has been done yet. This is the plan for a later, separate step.

## 1. Why it will merge cleanly

- **Same versions.** Expo SDK 54, RN 0.81.5, React 19.1, expo-router 6, NativeWind 4, TanStack Query 5
  and Zustand 5 are pinned to `mobile-app`'s versions.
- **Same design system.** `constants/*`, `context/ThemeContext.tsx`, `components/primitives/*`,
  `SearchBar` and `TabBar` are unmodified copies, except:
  - `TabBar`: the three-tab route list, and an explicit `position: absolute` on the pill. On web,
    NativeWind's `className` isn't applied to `Animated.View`. Worth porting the pill fix to
    `mobile-app` too.
- **Same patterns.** Services + `use<Domain>` hooks + Zustand stores, `@/` imports, expo-router.
- **`Place` is a subset of IPD-27's `Place`**: `id`, `name`, `address`, `latitude`, `longitude`,
  `category`. Real places can be passed in directly.

## 2. Copy over

| From `ar-navigator/`                                                                                    | To `mobile-app/`                                               | Notes                                                                                 |
| ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `core/**`                                                                                               | `lib/nav/**` (or `core/`)                                      | Pure TS + tests. Add `vitest` as a dev dependency, or port the tests to Jest          |
| `services/routing.ts`, `instructions.ts`, `osmScene.ts`                                                 | `services/`                                                    | Point `fetchWalkingRoute` at the backend (see §3)                                     |
| `hooks/useLocation.ts`, `useRoute.ts`, `useNavigationSession.ts`                                        | `hooks/`                                                       | `mobile-app` currently only reads location once. This adds continuous GPS and compass |
| `store/locationStore.ts`, `navStore.ts`, `arStore.ts`                                                   | `store/`                                                       |                                                                                       |
| `components/composed/NavHud.tsx`, `ManeuverIcon.tsx`, `StepRow.tsx`, `RouteMap*.tsx`, `routeMapHtml.ts` | `components/composed/`                                         |                                                                                       |
| `components/three/**`                                                                                   | `components/three/**`                                          | V1                                                                                    |
| `components/ar/**`                                                                                      | `components/ar/**`                                             | V2                                                                                    |
| `app/(tabs)/navigate.tsx`                                                                               | a navigation screen, e.g. `app/(tabs)/place/[id]/navigate.tsx` |                                                                                       |
| `app/(tabs)/ar.tsx`                                                                                     | **replaces the placeholder** `mobile-app/app/(tabs)/ar.tsx`    |                                                                                       |

**Don't copy** these dev-only helpers:

- the `__arnav` store hook in `app/_layout.tsx`
- `utils/webFonts*`, unless you want Inter/Manrope on web; if so, also consider loading them on native

## 3. Connect the IPD-27 data

1. **Destination.** From the place detail screen (`screens/place/usePlaceScreenState.ts` currently opens
   Google Maps by deep link), set `useNavStore.setDestination(place)` and `router.navigate(...)` to the
   navigation or AR screen instead.
2. **Route.** Add a backend endpoint such as `GET /api/v1/transport/walking-route?from=lat,lng&to=placeId`
   that returns the `WalkingRoute` shape (`coordinates`, `steps[]` with instruction / maneuver / street,
   `distanceMeters`, `durationSeconds`).
   - It can reuse `backend/src/lib/googleMaps.ts`, but that currently returns only the _overview_
     polyline without steps. Add `steps` from the Directions response, or use a self-hosted OSRM.
   - The Google key stays on the server.
   - The app can also decode `route_cache.polyline` with `core/route/geo.ts → decodePolyline`.
3. **Itineraries.** Each `stop → stop` leg of an itinerary can be navigated in turn. Call
   `setDestination` with the next stop on arrival.

## 4. Native changes `mobile-app` will need (only for V2)

- Dependencies:
  - `@reactvision/react-viro@2.56.0` with the npm `overrides` entry (`"@reactvision/react-viro":
{ "react": "$react" }`), so only one React is installed
  - `expo-gl`, `expo-asset`, `expo-file-system`, `three`, `@react-three/fiber` (V1)
  - `react-native-webview`
- `app.json` plugins:
  - `["@reactvision/react-viro", { "android": { "xRMode": ["AR"] }, "ios": { "cameraUsagePermission": "…" } }]`
  - the `expo-location` permission text
  - the camera permission
- A development build (EAS). `mobile-app` already has `expo-dev-client`.
- Replace the Google `react-native-maps` usage over time. V1 plus the OSM `RouteMap` cover navigation;
  the Explore map could move to Leaflet/OSM or MapLibre.

## 5. Suggested order

1. Merge V1 behind a feature flag (runs in Expo Go, low risk).
2. Add the walking-route backend endpoint and switch `fetchWalkingRoute` to it.
3. Add V2 plus the Viro config plugin and ship a development build to testers.
4. Optional: ARCore Geospatial (VPS) anchors for street-accurate placement. This needs a Google Cloud
   key in the app, so it's a policy decision for the team.
