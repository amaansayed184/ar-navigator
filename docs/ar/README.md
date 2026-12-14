# AR Navigation Documentation

**Code snapshot:** 28 October 2026\
**Primary implementation:** `D:/ipd/ipd27-ar-app`\
**Related standalone prototype:** `D:/ipd/ar-navigator`

This documentation describes the two navigation experiences implemented in the project. V1 and V2 are names for presentation modes, not Expo SDK versions or sequential application releases. Both modes share routing, geographic conversion, location state, and navigation logic.

## Document map

| Version                              | Project overview            | Design specification      | Technical features and implementation            |
| ------------------------------------ | --------------------------- | ------------------------- | ------------------------------------------------ |
| **V1: 3D walking navigation**        | [V1 overview](v1/README.md) | [V1 design](v1/design.md) | [V1 technical features](v1/technicalfeatures.md) |
| **V2: camera AR walking navigation** | [V2 overview](v2/README.md) | [V2 design](v2/design.md) | [V2 technical features](v2/technicalfeatures.md) |

Read an overview first for scope and user journeys, the design document for screen composition and interactions, and the technical document for data contracts, algorithms, source ownership, configuration, and verification.

## What each version actually does

| Dimension               | V1                                                   | V2                                                               |
| ----------------------- | ---------------------------------------------------- | ---------------------------------------------------------------- |
| Main view               | A rendered 3D map of roads and buildings             | Live rear-camera preview with projected guidance                 |
| User position           | GPS, filtered and conditionally snapped to the route | Same GPS pipeline, plus a short display prediction               |
| View direction          | Fused travel direction/compass, with route fallback  | Camera orientation from motion sensors                           |
| Rendering               | Three.js through React Three Fiber                   | Skia paths and Reanimated marker transforms                      |
| Camera permission       | Not needed by the V1 screen                          | Required                                                         |
| Surroundings data       | OpenStreetMap ways through Overpass                  | Camera preview; Overpass is not needed by the AR overlay         |
| Walking route           | OSRM foot service with Valhalla pedestrian fallback  | Same service                                                     |
| Desktop demonstration   | Browser simulation available                         | Browser displays a fallback directing users to V1                |
| Ground model            | A flat rendered map plane                            | An assumed ground plane below the phone                          |
| Physical world tracking | GPS-based map navigation                             | Sensor-based overlay; no visual localization or surface tracking |
| Multi-stop integration  | Supported by the combined app's destination queue    | Supported by the same queue                                      |

The term “AR” is used as the project umbrella. V1 is technically a 3D map navigation experience. V2 is augmented reality in the camera-overlay sense: the camera shows the scene while GPS and orientation sensors determine where graphics appear.

## Repository boundaries

### Combined tourism application

`ipd27-ar-app` is the primary reference because it connects navigation to real tourism-place data and itinerary stops. Its manifest declares Expo `^57.0.0`, React Native `0.86.3`, and React `19.2.3`.

Its navigation entry points are:

- `app/(tabs)/ar.tsx`: destination discovery, currently oriented around food places and saved places.
- `app/nav/route.tsx`: shared route preview.
- `app/nav/navigate.tsx`: V1.
- `app/nav/ar.tsx`: V2 wrapper.
- `screens/place/usePlaceScreenState.ts`: passes a place into navigation.
- `app/(tabs)/itinerary/[id].tsx`: passes an ordered set of destinations into navigation.

The combined app inherits authentication and API access from the tourism application. The walking-route service itself still calls public routing providers directly.

### Standalone navigator

`ar-navigator` declares Expo `~54.0.33`, React Native `0.81.5`, and React `19.1.0`. It exposes Explore, Navigate, and AR tabs, uses sample destinations and Nominatim search, and does not require the tourism backend or its authentication.

At the documentation snapshot, direct file comparisons found identical implementations for the navigation engine, pose filter, geographic AR projection, arrow placement, heading calibration, routing service, Overpass service, navigation-session hook, route hook, AR overlay, and 3D scene. The application shells, location hook, destination store, and integration flows differ. These are copied source trees, not a shared package; future divergence remains possible.

### Separate WebXR proof of concept

`IPD-27-main/ar-guiding-poc` is a separate Vite/Three.js browser application. It contains WebXR session setup, hit testing, anchors, simulation, and optional emulator support. Its surface placement and tracked AR behavior must not be attributed to the current native V2 camera overlay.

## Shared system overview

```mermaid
flowchart TD
    A[Place or itinerary stop] --> B[Destination store]
    C[GPS and compass] --> D[Location store]
    B --> E[Walking-route query]
    D --> E
    E --> F[OSRM foot / Valhalla pedestrian]
    F --> G[WalkingRoute]
    G --> H[Local route geometry]
    D --> I[Pose filter]
    H --> J[Navigation engine]
    I --> J
    J --> K[V1: Three.js map and HUD]
    J --> L[V2: camera overlay and HUD]
    M[Overpass roads and buildings] --> K
    N[Phone orientation sensors] --> L
```

## Evidence and interpretation

- **Implemented** means an identifiable source path exists and was inspected.
- **Static verification** means TypeScript checked successfully; it does not establish rendering speed, battery use, GPS accuracy, or physical alignment.
- **Validation plan** means a proposed test, not a completed test.
- **Proposed improvement** means a documented next step, not an existing capability.

All five code projects passed `tsc --noEmit --incremental false` during the preceding review in this chat. No new phone walk, runtime benchmark, API availability test, native build, or unit-test execution was performed for this documentation. Existing test files are described as coverage present in source, without repeating old README test counts as current results.

Service addresses below describe the code configuration. This documentation does not assert current provider availability, quotas, prices, or usage-policy compliance. No secret environment values are included.

## Maintenance rules

1. Update these documents when thresholds, route shapes, native dependencies, or screen flows change.
2. Verify claims against the relevant source file; older root READMEs contain outdated SDK and AR workflow descriptions.
3. Keep source behavior, known gaps, and future ideas explicitly distinguished.
4. Record the device, app build, route, environment, and measured result when adding field-test evidence.
5. Update both version documents when changing shared location, routing, or navigation logic.

## Main sources

- [Combined manifest](../../package.json)
- [Combined native configuration](../../app.json)
- [Navigation state](../../store/navStore.ts)
- [Navigation-session hook](../../hooks/useNavigationSession.ts)
- [Standalone manifest in Git history](https://github.com/amaansayed184/ar-navigator/blob/1bfa3d4/package.json)
- [Historical integration plan](https://github.com/amaansayed184/ar-navigator/blob/1bfa3d4/docs/INTEGRATION.md)
