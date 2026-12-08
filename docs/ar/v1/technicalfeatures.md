# V1 — Technical Features and Implementation

**Snapshot:** 28 October 2026\
**Primary source tree:** `ipd27-ar-app`\
**Related:** [Overview](README.md) · [Design](design.md)

This is an implementation reference for the current 3D walking navigator. It explains data ownership, algorithms, rendering, configuration, known limitations, and validation. Values are source constants, not measured performance guarantees.

## 1. Technology stack

These are declared dependency versions/ranges in the combined app's `package.json`, not a report of every resolved lockfile version.

| Layer                | Dependency                | Declared version    | Responsibility                           |
| -------------------- | ------------------------- | ------------------- | ---------------------------------------- |
| Application runtime  | Expo                      | `^57.0.0`           | Native/web app runtime                   |
| UI                   | React / React Native      | `19.2.3` / `0.86.3` | Screens and controls                     |
| Navigation           | Expo Router               | `~57.0.26`          | File-based routes                        |
| 3D renderer          | Three.js                  | `^0.180.0`          | Geometry, materials, cameras             |
| React 3D integration | React Three Fiber         | `^9.8.1`            | Scene composition and frame callbacks    |
| Native GL            | Expo GL                   | `~57.0.2`           | Native rendering surface                 |
| Geographic sensors   | Expo Location             | `~57.0.21`          | Foreground position and compass watchers |
| Server state         | TanStack React Query      | `^5.99.2`           | Route/scene queries and cache            |
| Local state          | Zustand                   | `^5.0.12`           | Location and destination state           |
| Native preview map   | React Native WebView      | `13.16.1`           | Embedded Leaflet page                    |
| Styling              | NativeWind / theme tokens | `^4.2.3` / local    | Shared screen appearance                 |
| Unit tests           | Vitest                    | `^5.0.4`            | Framework-free tests                     |
| Static checking      | TypeScript                | `~6.0.3`            | Type checks                              |

The preview loads Leaflet 1.9.4 from a CDN inside its HTML. That is separate from the Three.js navigator. The app also contains `react-native-maps` for other screens; the V1 navigation scene does not use it.

## 2. Module ownership

| Module                           | Role                                            | Key output                       |
| -------------------------------- | ----------------------------------------------- | -------------------------------- |
| `app/nav/navigate.tsx`           | Coordinates V1 queries, state, scene, and HUD   | Rendered screen                  |
| `hooks/useRoute.ts`              | Freezes origin and fetches walking route        | Query state + destination/origin |
| `services/routing.ts`            | Normalizes OSRM/Valhalla                        | `WalkingRoute`                   |
| `hooks/useLocation.ts`           | Starts shared foreground watchers               | Updates `locationStore`          |
| `hooks/useNavigationSession.ts`  | Converts live/simulated pose and runs engine    | `NavState`, geometry, `poseRef`  |
| `core/nav/poseFilter.ts`         | Position smoothing and heading selection        | Filtered position/heading        |
| `core/nav/navigationEngine.ts`   | Progress, turns, arrival, off-route logic       | `NavState`                       |
| `core/route/geo.ts`              | Geographic conversion, decoding, simplification | `NavRoute`                       |
| `core/route/geometry.ts`         | Polyline projection and measurements            | `RouteGeometry`                  |
| `services/osmScene.ts`           | Fetches/parses map surroundings                 | `OsmScene`                       |
| `components/three/*`             | City, ribbon, markers, camera                   | 3D scene                         |
| `components/composed/NavHud.tsx` | Shared guidance controls                        | Instruction/progress/arrival UI  |

## 3. Data contracts

### 3.1 Destination

The navigation `Place` contains `id`, `name`, `latitude`, `longitude`, a source discriminator, and optional address, city, description, category, rating, and review count. The source union is `sample | search | pin | ipd27`; this type does not imply that every source has a currently exposed picker UI.

`utils/navPlace.ts` adapts tourism-place records. It preserves coordinates and maps stored Google rating fields into the navigation display shape. It does not call Google routing.

### 3.2 Provider-normalized walking route

```ts
interface WalkingRoute {
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number };
  coordinates: { lat: number; lng: number }[];
  steps: {
    instruction: string;
    maneuver: ManeuverKind;
    streetName: string;
    distanceMeters: number;
    location: { lat: number; lng: number };
  }[];
  distanceMeters: number;
  durationSeconds: number;
  provider: string;
}
```

The provider's full coordinate sequence supports preview and scene queries. A simplified local route supports active navigation. As a result, provider distance and engine geometry distance need not match exactly.

### 3.3 Local route and pose

`NavRoute` contains an identifier, a destination summary, at least two `RoutePoint` values, a `demo | geo` source, and optional geographic origin/destination. A point's local position is `{x,z}` in metres.

`UserPose` is `{position, heading}`. Heading is radians, zero toward negative Z, positive counterclockwise. `LivePose` additionally carries GPS accuracy and a simulation flag for rendering.

### 3.4 Engine state

`NavState` includes arrival/off-route flags, off-route distance, segment index, next waypoint, waypoint counts, route progress, remaining distance, straight-line destination distance, relative destination bearing/side, current instruction, and a newly reached waypoint if one was crossed.

The engine does not contain React, networking, camera APIs, or persistence. It can be exercised with deterministic poses in unit tests.

## 4. State and request lifecycle

```mermaid
sequenceDiagram
    participant UI as Place/itinerary UI
    participant Store as navStore
    participant Hook as useWalkingRoute
    participant GPS as locationStore
    participant Router as Routing service
    participant Session as useNavigationSession
    participant Scene as V1 scene/HUD
    UI->>Store: setDestination or setTrip
    Store->>Hook: destination; origin cleared
    GPS->>Hook: latest fix
    Hook->>Store: freeze origin
    Hook->>Router: fetchWalkingRoute(origin, destination)
    Router-->>Hook: WalkingRoute
    Hook->>Session: route and destination
    GPS->>Session: new fix / heading
    Session->>Session: filter -> project -> update engine
    Session-->>Scene: state + mutable pose reference
```

The walking query key is `['walking-route', destinationId, originLat, originLng]`, with `staleTime: Infinity`, one query retry, and a 500 ms retry delay. Infinite stale time only affects freshness while the query remains cached; it does not provide durable offline storage.

The destination coordinates are not part of the key. If coordinates change under the same ID and origin, the existing cached route can be reused. Recalculation updates the origin from the current fix rather than forcibly refetching the existing key; an identical origin may therefore not produce a new request.

## 5. GPS acquisition and origin freezing

The location hook requests foreground permission, optionally seeds from a last-known fix up to two minutes old, and starts `watchPositionAsync` with `BestForNavigation`, a requested 1000 ms interval, and zero distance interval. OS behavior can vary; these settings are requests rather than delivery guarantees.

Last-known accuracy is raised to at least `30.5 m` so an old cached fix cannot immediately satisfy the precise-origin threshold. The route hook freezes the origin when accuracy is at most `30 m`. Otherwise, a timer allows the latest available fix after five seconds from destination selection. If no fix exists, the route remains waiting.

Compass updates are published only when at least 100 ms has elapsed and heading changed by at least one degree. True heading is preferred when available; magnetic heading is the fallback. The store also records the true-minus-magnetic difference as declination.

The web path skips the Expo compass watcher. It can still receive browser location. If no compass/course is usable, heading falls back to route direction.

### Mock location

`EXPO_PUBLIC_MOCK_LOCATION=true` pins the location to configured coordinates. Defaults are latitude `18.922`, longitude `72.8347`, with reported accuracy 5 m and unknown speed/course. Native compass watching still runs. This mode is useful for UI work but does not represent a real walking trace.

## 6. Walking-route provider strategy

The primary URL configured in source is:

```text
https://routing.openstreetmap.de/routed-foot/route/v1/driving
```

The path includes `driving`, but it is under the configured `routed-foot` deployment. Document the full service path rather than interpreting the last segment alone as evidence of car routing.

The request sends longitude/latitude pairs, `overview=full`, `geometries=geojson`, and `steps=true`. Returned coordinates are converted from `[lng,lat]` into the internal object shape.

The backup is `https://valhalla1.openstreetmap.de/route`, requested with `costing: 'pedestrian'`, kilometre units, and two locations. Its encoded shape uses precision 6. Maneuver types are mapped to the shared maneuver union.

### Hedging and timeouts

1. Start OSRM immediately.
2. Start Valhalla after 4000 ms if needed, or sooner after primary failure.
3. Accept the first successful normalized response.
4. Reject after both providers fail.
5. Abort remaining provider work in the outer cleanup.

Each fetch has a 10-second timeout. This is not a single 10-second upper bound for the entire query: delayed backup launch and the query-level retry can extend total waiting time.

**Known cancellation gap:** if cancellation occurs before the backup starts, the primary rejection can reach `fail()`, while `startBackup()` declines to start because the signal is aborted. The outer promise has no explicit abort rejection in that branch and may remain pending. Neither fetch helper proactively handles an already-aborted input signal before adding its listener. These cases need tests before describing cancellation as fully reliable.

## 7. Geographic conversion and route preparation

For latitude/longitude in radians relative to origin `(lat0,lng0)`:

```text
x = (lng - lng0) * R * cos(lat0)
z = -(lat - lat0) * R
R = 6,378,137 metres
```

This local equirectangular projection maps east to positive X and north to negative Z. It is a local approximation, not a global terrain model.

`routeFromLatLngs()` performs these steps:

1. Copy the provider coordinate list.
2. Prepend the actual origin when it differs from the snapped provider start by more than 3 m.
3. Append the actual destination when it differs from the provider endpoint by more than 3 m.
4. Require at least two coordinates.
5. Use the first coordinate as the local geographic origin.
6. Simplify with Douglas–Peucker, default tolerance 1.5 m.
7. Filter very short interior spacing below 0.5 m.
8. Assign start, waypoint, and destination IDs.

The added endpoint connectors are straight segments. They have no pedestrian-access validation. The projection and simplifier also do not encode floor level or elevation.

## 8. Pose filtering and heading selection

### Position smoothing

For each position coordinate, the filter uses:

```text
alpha = clamp(4 / max(accuracy, 4), 0.25, 1)
filtered = previous + alpha * (measurement - previous)
```

Better reported accuracy gives more weight to the new fix. Even a low-quality fix contributes at least 25%. This is a simple low-pass filter, not a Kalman filter or map-matching engine.

### Travel direction

GPS course is accepted when speed is at least `0.7 m/s`. Otherwise, a movement baseline of at least 4 m can estimate direction from the smoothed track. Derived course is accepted when movement speed over that baseline is at least `0.42 m/s`; when GPS speed is unavailable, the derived speed is also stored.

A course freshness window of five seconds is used. While walking with fresh course, the course wins over compass. Otherwise, the smoothed compass is preferred. An old course can still be the final fallback when no compass exists; the filter does not simply erase all directional information on timeout.

Compass smoothing blends sine/cosine components with a factor of 0.2. This avoids treating 359 degrees and 1 degree as opposite directions.

### Display snapping

The engine evaluates the filtered position. The displayed position is replaced by `geometry.pointAt(progressMeters)` only when the user is on route, not arrived, and not receiving `to-start`. Thus navigation decisions and displayed map position have related but distinct inputs.

## 9. Navigation engine algorithms

### Projection

For a segment from A to B and position P:

```text
t = clamp(dot(P-A, B-A) / squaredLength(B-A), 0, 1)
Q = A + t * (B-A)
offset = distance(P, Q)
along = cumulativeLengthBeforeSegment + t * segmentLength
```

The engine searches only from `currentSegment - 1` through `currentSegment + 2`. This limits accidental jumps to a nearby later segment on routes that double back. It can also delay recovery when the user appears much farther along the route; it is not a global probabilistic map matcher.

### Turns

Turns are computed from adjacent route segment vectors. Absolute angle thresholds are:

| Angle            | Engine maneuver   |
| ---------------- | ----------------- |
| Under 20°        | Continue          |
| 20° to under 50° | Slight left/right |
| 50° through 150° | Turn left/right   |
| Over 150°        | U-turn            |

The engine skips straight-through vertices. It announces a maneuver inside 20 m on geographic routes; farther away it shows Continue with a “Then …” preview. Provider step text is used in preview, while active turn classification comes from geometry.

`streetAt()` associates an instruction point with the nearest named non-depart/non-arrive maneuver within 25 m. This preserves street names without using the provider step index as the engine's progress state.

### Join, off-route, and arrival

- A geographic route is joined when lateral offset is at most 15 m.
- Before joining, guidance says Head to the start.
- After joining, offset above 15 m marks off-route unless already arrived.
- Arrival latches when direct destination distance is at most 12 m, or when remaining route distance is at most 12 m and lateral offset is at most 15 m.
- `reset()` clears arrival, segment progression, and joined state.

Direct-distance arrival can complete a route near its endpoint even if a remaining loop or barrier exists. This is an important limitation of the current proximity rule.

## 10. Automatic rerouting

`useAutoReroute()` observes engine states. It waits for more than six seconds of continuous off-route state and enforces more than 15 seconds between reroute attempts. It then sets a “Rerouting…” status and calls the route hook's recalculation function.

Returning on route clears the off-route timer. Receiving changed route data clears the status. The hook does not itself model route-request failure. It also cannot reroute solely because GPS is inaccurate before the engine has ever joined the route: `offRoute` is gated by joined state.

In V1, rerouting is disabled while browser simulation is active.

## 11. OSM surroundings pipeline

### Download area

`sceneBounds()` expands the route by a default 150 m margin, then caps latitude/longitude span to approximately 2500 m around the starting coordinate. Longer routes can therefore extend beyond the downloaded city geometry.

### Providers

The code tries four Overpass endpoints sequentially: `lz4.overpass-api.de`, `z.overpass-api.de`, `overpass-api.de`, and `overpass.kumi.systems`. Each request has a 15-second client timeout. The Overpass query declares a 25-second server timeout and requests building/highway ways with geometry and tags.

V1 applies one query-level retry. Long waits are possible if several providers time out. Optional map surroundings do not block the route-only view.

### Parsing

The parser supports OSM `way` elements. Buildings require sufficient footprint points; duplicate closing vertices are removed. It does not reconstruct multipolygon relations or interior holes.

Building height uses a positive numeric `height` tag capped at 250 m; otherwise `building:levels * 3.2 + 1`, also capped; otherwise 10 m. `parseFloat` does not perform unit conversion, so unusual units in tags require care.

Road width is based on a fixed class table: trunk 14 m, primary 13, secondary 11, tertiary 9, residential/unclassified 7, living street 6, service 5, pedestrian 6, footway/steps/cycleway 2.5, and path 2. Unsupported highway classes are omitted.

## 12. Rendering pipeline

### Platform canvas

`Canvas3D.tsx` exports the web Fiber canvas. `Canvas3D.native.tsx` exports the native Fiber canvas backed by Expo GL. Both use the same scene components.

### Geometry batching

Road strips are grouped into major, minor, and path buffers. Building extrusions are merged into one geometry, and temporary geometry parts are disposed. This reduces object/draw-call overhead relative to one React mesh per building or road.

`buildStrip()` generates a continuous polyline ribbon with mitred joins. It includes distance-along and across-strip attributes for the route shader. The miter extension is capped at 2.5 times half-width to avoid extreme corner spikes.

### Guidance material

The ribbon uses a custom transparent shader with no depth test/write. Its default half-width is 1.6 m and look-ahead distance 250 m. Shader uniforms carry progress and time; chevrons move through texture-free arithmetic on the along/across attributes.

### Camera

The screen creates a perspective camera with 55° field of view, near plane 0.5 m, and far plane 2000 m. Follow targets are 18 m behind, 12 m above, and 14 m ahead of the user. Overview fits the route bounds and adds a margin; extremely long routes still need validation against the fixed far plane and ground extent.

Position smoothing factors are time-based:

```text
display position: 1 - exp(-4 * dt)
display yaw:      1 - exp(-3 * dt)
camera/target:    1 - exp(-2.5 * dt)
```

This makes smoothing less dependent on frame rate than a fixed per-frame percentage. It does not establish a particular achieved frame rate.

### Native HUD projection

The destination anchor is projected into screen pixels approximately every 100 ms. A separate label component owns the resulting state, reducing screen-wide rerenders. Changes below one pixel with the same visibility state are ignored.

## 13. Simulation, ETA, and itinerary semantics

Simulation advances by `1.4 m/s` in 100 ms ticks, follows the route tangent, and stops its interval at arrival. It resets the engine when enabled. Returning to real tracking creates a fresh pose filter and resets the engine.

The HUD estimates remaining time with `remainingMeters / 1.3`. The preview uses provider duration. Simulation speed, HUD speed, and provider travel assumptions are therefore distinct.

Multi-stop navigation stores a queue in Zustand. Each next-stop action changes destination and clears origin, producing a new walking leg. It does not persist progress, optimize stop order, or follow multimodal backend transport instructions.

## 14. Configuration and run commands

From the combined app directory:

```powershell
Set-Location D:\ipd\ipd27-ar-app
npm run dev
```

The existing `dev` script starts Expo on port 8082 with LAN mode by default, a Windows filesystem preload, disabled Metro file cache, two workers, and cache clearing. `npm run dev -- --tunnel` selects tunnel mode. These commands start development processes; they were not run for this documentation.

For a browser, the existing script is `npm run web`. For native builds, `npm run android` / `npm run ios` invoke Expo native run commands and can generate/build native artifacts.

| Variable                                       | Meaning                                                                                   |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `EXPO_PUBLIC_API_URL`                          | Tourism API base URL; `auto` resolves the Expo host with port 3000 and `/api/v1`          |
| `EXPO_PUBLIC_SUPABASE_URL`                     | Combined-app authentication endpoint                                                      |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY`                | Public client key for combined-app authentication                                         |
| `EXPO_PUBLIC_MOCK_LOCATION`                    | Exact string `true` enables pinned location                                               |
| `EXPO_PUBLIC_MOCK_LAT`, `EXPO_PUBLIC_MOCK_LNG` | Optional mock coordinates                                                                 |
| `GOOGLE_API_KEY`                               | Used by the host app's map configuration; V1 OSRM/Overpass navigation does not require it |

An explicit API base URL should include the backend's `/api/v1` prefix. The checked-in `.env.example` is incomplete/outdated relative to the current auth and auto-host implementation. Never put privileged server credentials in `EXPO_PUBLIC_*` values.

Metro pins `three` imports to one resolution and enables `.mjs` files. The custom entry loads polyfills before `expo-router/entry`. Preserve these assumptions when moving the scene into another app.

## 15. Testing and validation

### Existing source coverage

| Test file                           | Scope                                                                                                       |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `core/nav/navigationEngine.test.ts` | Turn progression, local-segment behavior, joining, off-route, arrival flow, reset, direction classification |
| `core/nav/poseFilter.test.ts`       | Accuracy-sensitive smoothing, walking course, compass fallback                                              |
| `core/nav/streetNames.test.ts`      | Named maneuver matching and exclusions                                                                      |
| `core/route/geo.test.ts`            | Polyline decoding, local coordinates, route conversion; also standalone edge-indicator utility checks       |
| `services/instructions.test.ts`     | OSRM wording and Valhalla maneuver mapping                                                                  |
| `services/osmScene.test.ts`         | Height rules, footprint parsing, bounded download area                                                      |

Some tested utility functions are not directly rendered by the active V1 screen. Test presence should not be treated as proof of a visible UI feature.

The combined app has Vitest installed/configured but no `npm test` script. With dependencies already installed, a developer can run:

```powershell
node node_modules/typescript/bin/tsc --noEmit --incremental false
node node_modules/vitest/vitest.mjs run
```

The standalone app has its own `npm test` and `npm run typecheck` scripts. Type checks passed in the preceding review; tests were not rerun during this documentation task.

### Proposed runtime matrix

| Scenario                             | Expected observation                                                   |
| ------------------------------------ | ---------------------------------------------------------------------- |
| Permission denied                    | Clear permission explanation and a usable return/retry path            |
| Initial coarse fix, then precise fix | Origin freezes once; no route storm                                    |
| No precise fix after five seconds    | Latest existing fix becomes origin                                     |
| OSRM slow/fails                      | Backup starts and first valid result wins                              |
| Cancellation before hedge            | Promise settles and requests stop; currently a gap to fix              |
| Overpass unavailable                 | Route-only navigation with explicit message                            |
| Walk an L-shaped route               | Correct turn sign, instruction, and street association                 |
| Leave route after joining            | Rejoin instruction, then bounded reroute attempts                      |
| Start far from the route             | Head-to-start state; inspect absence of automatic off-route reroute    |
| Long route                           | Inspect missing surroundings, overview clipping, and scene performance |
| Browser simulation                   | Clear simulation label, no automatic reroute, arrival completion       |
| Next itinerary stop                  | Destination advances and new origin/route are obtained                 |
| Background/exit                      | Measure watcher/resource behavior; cleanup is incomplete               |

## 16. Known gaps and extension points

- Add explicit cancellation settlement and routing-service tests.
- Add reference-counted or lifecycle-aware location watcher cleanup.
- Handle stale fixes and initial far-off-route recovery deliberately.
- Separate query identity from destination ID alone when coordinates can change.
- Add a forced refresh path when origin coordinates do not change.
- Stream surroundings as the user moves, rather than retaining only a bounded start-area scene.
- Validate route connectors and arrival rules for barriers and loops.
- Move routing/scene requests behind a backend if centralized caching, observability, and provider control are needed.
- Add physical-device performance, thermal, and battery measurements before making capacity claims.

## 17. Source references

- [Manifest](../../../package.json), [app configuration](../../../app.json), [Metro](../../../metro.config.js)
- [Routing](../../../services/routing.ts), [route hook](../../../hooks/useRoute.ts), [location](../../../hooks/useLocation.ts)
- [Session](../../../hooks/useNavigationSession.ts), [pose filter](../../../core/nav/poseFilter.ts), [engine](../../../core/nav/navigationEngine.ts)
- [Geo adapter](../../../core/route/geo.ts), [geometry](../../../core/route/geometry.ts), [street names](../../../core/nav/streetNames.ts)
- [OSM scene](../../../services/osmScene.ts), [city](../../../components/three/City.tsx), [strip geometry](../../../components/three/strip.ts)
- [Camera/scene](../../../components/three/NavScene.tsx), [ribbon](../../../components/three/RouteRibbon.tsx), [markers](../../../components/three/Markers.tsx)
- [Rerouting](../../../hooks/useAutoReroute.ts), [navigation store](../../../store/navStore.ts), [test configuration](../../../vitest.config.ts)
