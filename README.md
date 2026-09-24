# AR Navigator (IPD-27 prototype)

A standalone Expo app that prototypes **walking navigation without Google Maps**, in two versions:

|              | Version 1 — **3D Navigate** tab                                                                                                           | Version 2 — **AR** tab                                                                                              |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| What you see | A 3D city model (real OpenStreetMap streets + buildings) with the route, arrows and a follow camera, like Google Maps' 3D navigation view | Your **camera view** with the route painted on the pavement, arrows, a floating turn sign and a red destination pin |
| Camera       | Not used                                                                                                                                  | Used (ARCore / ARKit via ViroReact)                                                                                 |
| Position     | GPS (+ compass for the view direction)                                                                                                    | GPS + compass to place the route, then precise AR tracking while you walk                                           |
| Runs in      | Browser (web), Expo Go (SDK 54), development build                                                                                        | **Development build only** (Android with ARCore, or iPhone)                                                         |

It is its **own git repository**, kept outside the IPD-27 project (`D:\ipd\ar-navigator`), and it
**does not change IPD-27's `mobile-app`**. Same stack and versions as `mobile-app`
(Expo SDK 54, React Native 0.81.5, React 19.1, expo-router 6, NativeWind 4, TanStack Query 5,
Zustand 5), and the same design system: `constants/colors.ts`, `constants/theme.ts`,
`tailwind.config.js`, `context/ThemeContext.tsx`, the `App*` primitives, `SearchBar` and `TabBar` are
copies from `mobile-app`.

## No Google APIs

| Need                                    | Service used (free, no API key)                | Replace in IPD-27 with                                                                |
| --------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------- |
| Walking directions + turn-by-turn steps | OSRM foot routing — `routing.openstreetmap.de` | IPD-27 backend endpoint (Google Directions server-side, or self-hosted OSRM/Valhalla) |
| Place search                            | Nominatim — `nominatim.openstreetmap.org`      | `GET /places`, `/places/nearby`                                                       |
| Map tiles (route preview)               | OpenStreetMap tiles via Leaflet                | same, or a hosted tile provider                                                       |
| 3D streets & buildings (V1)             | Overpass API — `*.overpass-api.de`             | same, cached server-side, or a vector-tile provider                                   |

These public services are for prototyping. They are rate-limited and have fair-use policies. Heavy or
production use should go through your backend or a hosted provider. Map data © OpenStreetMap
contributors (ODbL).

## Run it

```bash
cd ar-navigator
npm install
```

### In the browser (quickest; V1 + all screens, no camera AR)

```bash
npx expo start --web
```

Browsers don't give the app a compass, so the 3D view points along the route or your walking
direction. Use **Simulate walk** on the Navigate screen to demo a full trip from your desk. It is
labelled "SIMULATED WALK · not your GPS".

### On your phone — development build (needed for AR; also runs V1)

One-time build in Expo's cloud (EAS). You need a free Expo account. Log in yourself; the build takes
about 15 minutes:

```bash
npx eas-cli@latest login
npx eas-cli@latest build --profile development --platform android
```

- Answer **Yes** if it asks to create the EAS project or to generate an Android keystore.
- Install the APK from the link / QR code it prints.
- iPhone: `--platform ios` needs an Apple Developer account.

Then, every time you develop:

```bash
npm run start:tunnel
```

Open the **AR Navigator** app on the phone and scan the QR code. `--tunnel` works even on networks that
block device-to-device traffic, such as campus Wi-Fi.

### In Expo Go (V1 only)

The Play Store's Expo Go only runs the newest SDK. For SDK 54 install the matching Expo Go from
<https://expo.dev/go>, then run `npm run start:tunnel` and scan the QR code. The AR tab explains that it
needs the development build.

## Using it

1. **Explore**: allow location, pick a nearby sample landmark (South Mumbai) or search any place.
2. **Route preview**: an OSM map with the walking route, the time and distance, and turn-by-turn steps
   with street names.
3. **Start 3D navigation**:
   - **3D follow** view (heading-up) or **Overview**
   - next-turn card, e.g. "Turn left onto …"
   - remaining time and distance, and a GPS / heading status
   - automatic reroute after 8 s off route
   - arrival screen
4. **Navigate with AR camera** (development build):
   1. Point the phone at the ground until the white ring shows "Ground detected".
   2. Hold the phone up facing the street and tap **Start navigation**.
   3. Follow the amber path and arrows.
   4. If the path doesn't line up with the street (the compass is off), use **⟲ 5° / 5° ⟳** or
      **Re-align**. Waving the phone in a figure-8 calibrates the compass.

## What's real and what isn't

|                                       | Real                                   | Approximate / simulated                                                                                   |
| ------------------------------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Route, steps, street names            | Real OSM walking route                 | Coarse where OSM paths are incomplete                                                                     |
| Your position                         | Phone GPS (typically ±3–10 m)          | **Simulate walk** (clearly labelled) for demos                                                            |
| Direction                             | Phone compass (native)                 | Web: route or travel direction                                                                            |
| V1 city                               | Real OSM streets + building footprints | Building heights: tagged where available, otherwise ~10 m                                                 |
| V2 camera, tracking, ground detection | Real ARCore / ARKit                    | —                                                                                                         |
| V2 route placement                    | GPS + compass                          | A few metres or degrees off is normal; there is no visual positioning like Google's VPS (see Limitations) |

## Project structure

```
app/
  _layout.tsx              providers + theming (from mobile-app, minus auth)
  (tabs)/_layout.tsx       Explore · Navigate · AR (TabBar copied from mobile-app)
  (tabs)/index.tsx         Explore: GPS status, search, sample landmarks
  route.tsx                Route preview: OSM map, summary, steps, start buttons
  (tabs)/navigate.tsx      V1 — 3D navigator
  (tabs)/ar.tsx            V2 — AR (lazy-loads the native AR screen; Expo Go/web fallback)
core/                      pure TypeScript, unit-tested, no React Native
  route/                   route model, polyline geometry, lat/lng ⇄ metres, polyline decoding
  nav/                     navigation engine (progress, turns, off-route, arrival), street names
  geo/                     GPS+compass placement, drift correction, AR-frame conversions
services/                  routing (OSRM), places (Nominatim), osmScene (Overpass), step text
hooks/                     useLocation (expo-location), usePlaces, useRoute, useNavigationSession
store/                     zustand: navStore, locationStore, arStore
components/
  primitives/              copied from mobile-app (AppText, AppButton, AppCard, …)
  composed/                NavHud (instruction, bottom card, arrival, labels), RouteMap, rows…
  three/                   V1 scene: City, RouteRibbon, Markers, NavScene (react-three-fiber)
  ar/                      V2: ArNavigator (screen + HUD), ArScene (ViroReact scene)
```

## Checks

```bash
npm test            # 34 unit tests (engine, geo/AR maths, step text, OSM parsing)
npm run typecheck
npm run lint
npx expo-doctor     # 18/18
```

The Android JavaScript bundle (`npx expo export --platform android`) builds.

Tested in the browser: Explore, search, route preview, the whole V1 trip (simulated walk to arrival),
and the AR tab's web fallback.

**Not yet tested on a real phone:**

- the development build itself (the first EAS build will confirm ViroReact compiles)
- V2 camera AR
- V1 with real GPS and compass

## Limitations

- **Alignment accuracy (V2).** GPS is typically ±3–10 m and the compass can be 10°+ off near metal or
  cars, so the AR path can sit a little beside the real street. Rotate and re-align buttons are provided.
  ViroReact also supports ARCore **Geospatial** anchors (Google's camera-based positioning), which would
  fix this. It is deliberately off because it needs a Google Cloud API key inside the app.
- **Compass on web.** Browsers don't give the app a compass. The web build uses the route or travel
  direction instead.
- **iOS** needs an Apple Developer account to build. The code supports it, but it is untested.
- **Public OSM services** are rate-limited. Overpass is often busy, so the app tries several servers and
  falls back to "route only".
- **npm audit** reports 25 advisories (16 moderate, 9 high). All come from Expo SDK 54's own dev and
  build tooling (Metro, config plugins, `image-size`, `postcss`, `uuid`). That code runs on the
  developer's machine, not in the app on phones. The only fix is the Expo SDK 57 major upgrade, which
  would break version parity with `mobile-app` (29 advisories, same cause). Upgrade both together later.
- **No auth or backend.** Destinations come from sample data or OSM search, not from IPD-27.

See [docs/INTEGRATION.md](docs/INTEGRATION.md) for how to bring this into `mobile-app`.
