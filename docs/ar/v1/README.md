# V1 — 3D Walking Navigation

**Snapshot:** 28 October 2026\
**Implementation reference:** combined application, `ipd27-ar-app`\
**Companion documents:** [Design](design.md) · [Technical features](technicalfeatures.md) · [Documentation index](../README.md)

## 1. Purpose

V1 helps a pedestrian understand a walking route through a simplified 3D city view. It displays streets, building masses, a moving user marker, an animated route ribbon, upcoming turns, and the destination. Text cards provide the next action, remaining distance, estimated time, and location status.

The central design problem is translating geographic coordinates and a route polyline into guidance that remains readable while the user moves. A 3D follow camera shows the next part of the route; an overview camera helps explain the overall trip. The same navigation core also powers V2.

V1 does not open the camera. Its visual scene is generated from map data, and the user's position is determined from location readings. This makes V1 useful for route explanation, browser demonstration, and a fallback when camera navigation is unavailable.

## 2. Main capabilities

| Capability            | Current behavior                                                                 | Implementation                                     |
| --------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------- |
| Destination selection | Choose a backend place, saved place, place-detail destination, or itinerary stop | Destination screen and `navStore`                  |
| Walking-route preview | Map, provider distance/time, maneuver list, and mode-selection buttons           | `app/nav/route.tsx`                                |
| Walking directions    | OSRM foot request, with a hedged Valhalla pedestrian fallback                    | `services/routing.ts`                              |
| 3D surroundings       | Roads and extruded building footprints from Overpass                             | `services/osmScene.ts`, `City.tsx`                 |
| Follow view           | Camera moves behind and above the user's displayed pose                          | `NavScene.tsx`                                     |
| Overview view         | Camera fits route bounds using the narrower field of view                        | `NavScene.tsx`                                     |
| Route progress        | Completed ribbon disappears; remaining route stays emphasized                    | `RouteRibbon.tsx`                                  |
| Turn guidance         | Geometry-based instruction, optional street name, floating turn marker           | Navigation engine, `streetNames.ts`, `Markers.tsx` |
| Off-route recovery    | Rejoin instruction and automatic route request after sustained deviation         | Engine and `useAutoReroute.ts`                     |
| Arrival               | Full-screen completion card, restart, or next itinerary stop                     | `NavHud.tsx`, navigation screen                    |
| Browser simulation    | Walk the current route at a fixed simulated speed                                | `useNavigationSession.ts`                          |
| Degraded surroundings | Keep the route usable when Overpass fails                                        | Navigation screen                                  |

“Implemented” here means present in source. Field reliability remains a separate validation task.

## 3. User journeys

### 3.1 Select and navigate to a place

1. Open the combined app and complete its normal authentication flow.
2. Open the navigation tab. Its current title is “Where to eat?” and its main results focus on food categories.
3. Allow location access or retry after a permission failure.
4. Select a destination. The store records the destination and clears the previous origin.
5. The route hook waits for a usable position, then freezes an origin to avoid routing on every GPS change.
6. Review the route map, distance, duration, and steps.
7. Tap **Start 3D navigation**.
8. Follow the instruction card and route ribbon. Switch to **Overview** when the entire route is useful.
9. At arrival, choose **Done**, **Navigate again**, or the next itinerary stop.

Place-detail navigation and itinerary navigation enter this same downstream flow. The destination picker is food-oriented, but the navigation engine accepts any valid place coordinate supplied by those other entry points.

### 3.2 Navigate an itinerary

`setTrip(stops)` sets the first stop as the active destination and stores the rest in a queue. After arrival, the primary action names the next stop. `nextStop()` advances the queue, clears the origin, and allows a fresh route to be requested.

This is sequential walking navigation. It does not execute the backend's suggested train, taxi, bus, or metro legs. Changing to a new stop also does not automatically mark the itinerary completed or create a visited-place record.

### 3.3 Demonstrate in a browser

After obtaining a route, the browser-only **Simulate walk** control advances along its geometry. The screen labels this “SIMULATED WALK · not your GPS.” The simulated direction follows the route tangent, and automatic rerouting is disabled during simulation.

Simulation demonstrates route logic and visual behavior. It does not test real GPS drift, native OpenGL performance, compass interference, or battery consumption. The route still has to be obtained; simulation is not a complete offline mode.

## 4. Lifecycle

```mermaid
stateDiagram-v2
    [*] --> NoDestination
    NoDestination --> WaitingForLocation: Select place
    WaitingForLocation --> LoadingRoute: Freeze origin
    LoadingRoute --> RouteError: Providers fail
    RouteError --> LoadingRoute: Retry
    LoadingRoute --> Navigating: Route geometry available
    Navigating --> OffRoute: Joined route then exceeded threshold
    OffRoute --> LoadingRoute: Sustained deviation triggers reroute
    OffRoute --> Navigating: Rejoin existing route
    Navigating --> Arrived: Arrival condition
    Arrived --> WaitingForLocation: Next stop
    Arrived --> NoDestination: Done on final stop
    Navigating --> DestinationPicker: End navigation
```

This diagram summarizes application states across hooks and components; the source does not implement a single state-machine library. Ending navigation returns to the destination picker and preserves the selected destination. Clearing happens on final completion or an explicit store update.

## 5. Architecture in plain language

The route provider returns real-world coordinates and maneuver descriptions. The geographic adapter converts the coordinates into a small local plane measured in metres. The engine projects the user's filtered position onto that route and decides progress, the next turn, off-route status, and arrival.

The renderer does not make navigation decisions. It receives geometry and engine state, draws the city and track, and interpolates movement between location updates. This separation lets the same engine run behind a camera overlay in V2 or inside unit tests without a phone.

```mermaid
flowchart LR
    A[Destination + frozen origin] --> B[WalkingRoute service]
    B --> C[Geo adapter and RouteGeometry]
    D[GPS + compass] --> E[PoseFilter]
    C --> F[NavigationEngine]
    E --> F
    F --> G[Instruction and progress HUD]
    F --> H[NavScene]
    I[Overpass response] --> J[Road/building parser]
    J --> H
    H --> K[Follow or overview camera]
```

## 6. Data and integration boundaries

### Tourism backend

The combined application obtains places, saved destinations, and itineraries through its existing authenticated API client. `toNavPlace()` maps tourism-place fields into the smaller navigation destination model. The navigation store is in memory and is not a persistent trip history.

### Public map services

Walking routing calls OSRM/Valhalla directly. The preview loads Leaflet assets and OpenStreetMap raster tiles. V1 surroundings use Overpass. Each serves a different purpose: a successful walking route does not guarantee successful tiles or building downloads.

### Shared local state

`locationStore` holds the latest fix, compass heading, heading accuracy, magnetic declination, permission, and error. `navStore` holds destination, origin, selection time, and remaining stops. TanStack Query holds route and surroundings responses.

## 7. Platform and version scope

| Environment           | Source support                                      | Qualification                                                   |
| --------------------- | --------------------------------------------------- | --------------------------------------------------------------- |
| Combined app, browser | DOM React Three Fiber canvas and browser simulation | Tourism auth and API configuration are still required           |
| Combined app, Android | Native React Three Fiber canvas on Expo GL          | Validate with the actual Expo 57 build                          |
| Combined app, iOS     | Native canvas entry point exists                    | Device/build behavior was not tested in this documentation pass |
| Standalone navigator  | Similar V1 core under Expo 54                       | Uses sample places/Nominatim and different screen routes        |

Do not assume an old Expo Go compatibility statement applies to the combined app. The installed runtime must match the manifest and native dependencies.

## 8. Important limitations

1. **Map accuracy and location accuracy are different.** Rendering a clean road does not establish the user's exact lane, pavement, or building entrance.
2. **Surroundings are simplified.** Road widths are class-based estimates; building heights use tags, floor-count estimates, or a fallback. Terrain, interiors, and detailed facades are absent.
3. **Long routes can outgrow the downloaded surroundings.** The scene request is capped around the route's start; there is no moving tile-streaming system.
4. **The ribbon remains visible through buildings.** Depth testing is disabled for guidance readability, so it must not be interpreted as proof of a physically clear path.
5. **Endpoint connectors are geometric.** The adapter can append a straight connector to the actual destination coordinate. It does not verify doors, fences, or pedestrian access along that connector.
6. **ETA is approximate.** The navigation HUD uses remaining route metres divided by `1.3 m/s`; the preview uses the provider's duration. These can differ.
7. **Tracking cleanup is incomplete.** The location hook starts shared watchers without an unmount cleanup. Leaving the navigation screen does not itself stop location tracking.
8. **No persistent offline navigation is implemented.** Query-cache reuse is not an offline map package or durable route store.

## 9. Verification and readiness

Source tests cover route conversion, navigation transitions, pose filtering, street-name matching, instruction conversion, and Overpass parsing. They do not establish physical navigation accuracy. TypeScript passed during the preceding project review; unit tests and field tests were not rerun for these documents.

Before a device demonstration, verify that the destination is walkable, mock location is disabled for real walking, the API is reachable, route providers respond, and the native runtime matches the project. During the demonstration, record route acquisition time, visible location accuracy, missed turns, reroute behavior, frame stability, and arrival location. Use the detailed test matrix in [technicalfeatures.md](technicalfeatures.md).

## 10. Source guide

| Responsibility            | Source                                                            |
| ------------------------- | ----------------------------------------------------------------- |
| V1 screen                 | [navigate.tsx](../../../app/nav/navigate.tsx)                     |
| Shared route preview      | [route.tsx](../../../app/nav/route.tsx)                           |
| 3D composition and camera | [NavScene.tsx](../../../components/three/NavScene.tsx)            |
| City geometry             | [City.tsx](../../../components/three/City.tsx)                    |
| Track material            | [RouteRibbon.tsx](../../../components/three/RouteRibbon.tsx)      |
| Markers                   | [Markers.tsx](../../../components/three/Markers.tsx)              |
| Shared navigation engine  | [navigationEngine.ts](../../../core/nav/navigationEngine.ts)      |
| Route/GPS bridge          | [useNavigationSession.ts](../../../hooks/useNavigationSession.ts) |
| Destination queue         | [navStore.ts](../../../store/navStore.ts)                         |
