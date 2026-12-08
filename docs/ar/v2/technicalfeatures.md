# V2 — Technical Features and Implementation

**Snapshot:** 28 October 2026\
**Primary source tree:** `ipd27-ar-app`\
**Related:** [Overview](README.md) · [Design](design.md) · [Shared/V1 technical reference](../v1/technicalfeatures.md)

V2 combines live camera preview with route graphics projected from GPS and phone orientation. This document explains the actual sensor, geometry, rendering, calibration, and lifecycle paths. Constants are implementation values; accuracy and performance outcomes require field measurement.

## 1. Technical scope

The pipeline is:

```text
Place + GPS -> walking route -> local geometry -> navigation progress
Navigation progress -> fixed arrow positions / next turn / destination
Motion sensors -> camera orientation
GPS display position + orientation + correction + assumed height
    -> perspective projection -> Skia paths / marker transforms
Rear-camera preview + projected graphics + HUD -> camera navigation screen
```

There is no camera-image analysis, SLAM, visual-inertial odometry, depth map, plane detector, ARCore/ARKit session, or persistent physical anchor in this native overlay. The separate WebXR proof of concept has a different runtime architecture.

## 2. Dependencies and native integration

| Layer                   | Combined-app declaration | Role                                               |
| ----------------------- | ------------------------ | -------------------------------------------------- |
| Expo                    | `^57.0.0`                | Application runtime                                |
| React / React Native    | `19.2.3` / `0.86.3`      | Screen composition                                 |
| Expo Camera             | `~57.0.6`                | Rear-camera preview and permission state           |
| Expo Location           | `~57.0.21`               | Geographic position, compass metadata, declination |
| React Native Skia       | `2.6.2`                  | Ground-arrow paths                                 |
| React Native Reanimated | `4.5.1`                  | Sensors, worklets, shared values, transforms       |
| React Native Worklets   | `0.10.1`                 | Worklet runtime dependency                         |
| Gesture Handler         | `~2.32.0`                | Camera-area pan adjustment                         |
| AsyncStorage            | `2.2.0`                  | Assumed phone-height preference                    |
| TanStack Query          | `^5.99.2`                | Walking-route query                                |
| Zustand                 | `^5.0.12`                | Shared location/destination state                  |

These are manifest declarations, not a claim about all resolved dependency versions. The standalone navigator declares Expo 54, Skia 2.2.12, and Reanimated 4.1-series dependencies; its native runtime must be treated separately.

`app.json` sets portrait orientation and includes the Expo Camera plugin with an explanatory permission string and `recordAudioAndroid: false`. It also includes foreground-location permission configuration. No navigation feature records audio or video in the inspected component path.

## 3. Source ownership

| Source                                 | Responsibility                                                               |
| -------------------------------------- | ---------------------------------------------------------------------------- |
| `app/nav/ar.tsx`                       | Destination guard and platform-resolved component entry                      |
| `components/ar/ArNavigator.native.tsx` | Permission flow, route/session hooks, calibration eligibility, controls, HUD |
| `components/ar/ArNavigator.tsx`        | Browser fallback                                                             |
| `components/ar/ArOverlay.native.tsx`   | Motion sensors, orientation filtering, Skia paths, projected markers         |
| `core/ar/projection.ts`                | World/device conversion and perspective projection; worklet-safe functions   |
| `core/ar/pathArrows.ts`                | Arrow slots and next significant turn                                        |
| `core/ar/headingCalibration.ts`        | Circular heading-offset estimator                                            |
| `hooks/useNavigationSession.ts`        | Shared GPS-to-route progress pipeline                                        |
| `hooks/useAutoReroute.ts`              | Sustained off-route recovery                                                 |
| `components/composed/NavHud.tsx`       | Shared text guidance and completion UI                                       |

## 4. Shared navigation inputs

V2 uses the same `WalkingRoute`, `NavRoute`, `RouteGeometry`, `NavState`, and `LivePose` contracts as V1. The complete routing/GPS discussion is in the [V1 technical reference](../v1/technicalfeatures.md).

The essential shared values are:

| Behavior                                         | Current value                        |
| ------------------------------------------------ | ------------------------------------ |
| Preferred origin accuracy                        | At most 30 m                         |
| Maximum wait before using an existing coarse fix | 5 seconds from destination selection |
| Requested position-update interval               | 1000 ms                              |
| Geographic route simplification                  | 1.5 m                                |
| Join/off-route lateral threshold                 | 15 m                                 |
| Geographic arrival radius                        | 12 m                                 |
| Turn-announcement distance                       | 20 m                                 |
| Off-route reroute delay                          | More than 6 seconds                  |
| Minimum reroute interval                         | More than 15 seconds                 |
| HUD walking speed for ETA                        | 1.3 m/s                              |

The pose filter smooths GPS and chooses a heading from travel direction or compass. V2 uses its position/progress, but the overlay's viewing orientation comes from a second sensor pipeline. A shared-session heading and a camera heading are not interchangeable.

## 5. Thread and data-flow architecture

```mermaid
flowchart LR
    subgraph JS[JavaScript / React]
        A[Route query and destination]
        B[GPS store and navigation engine]
        C[Arrow-slot and marker selection]
        D[Calibration estimator and manual controls]
        E[HUD text]
        A --> B
        B --> C
        B --> E
    end
    subgraph UI[UI runtime / worklets]
        F[Rotation / gravity / magnetic sensors]
        G[Orientation filtering]
        H[Shared values]
        I[Perspective projection]
        J[Skia paths]
        K[Animated marker styles]
        F --> G
        G --> I
        H --> I
        I --> J
        I --> K
    end
    C --> H
    D --> H
    G -->|At most about 4 reports per second| D
```

The design avoids sending every orientation sample through React state. Arrow positions change primarily when progress enters another slot. Orientation changes update projection in worklets. Throttled orientation observations return to JavaScript for calibration and diagnostic labels.

This is not a guarantee that every operation is off the JavaScript thread. GPS, queries, React state, and the pan gesture's `.runOnJS(true)` path still run there. Skia also creates path objects in the derived-value computation; device profiling is still necessary.

## 6. Coordinate conventions

Three frames must remain consistent:

| Frame        | Axes                                           | Units             |
| ------------ | ---------------------------------------------- | ----------------- |
| Geographic   | Latitude/longitude                             | Degrees           |
| Route plane  | +X east, -Z north                              | Metres            |
| Sensor world | East, north, up (ENU); north may be magnetic   | Metres/directions |
| Device       | +X right, +Y toward top edge, +Z out of screen | Device-relative   |

The rear camera looks along device negative Z. A route-plane offset `(dx,dz)` maps to east `dx` and north `-dz`. Vertical position is supplied separately as marker height above assumed ground.

The shared navigation yaw is counterclockwise from north. `cameraHeading()` is clockwise from the sensor's north. `northBearing` is also a clockwise correction used by the projection. Mixing these signs is a common source of mirrored or reversed arrows.

## 7. Orientation data structure

`Orientation` stores world basis vectors expressed in device coordinates:

```ts
interface Orientation {
  ex: number;
  ey: number;
  ez: number; // east in device coordinates
  nx: number;
  ny: number;
  nz: number; // north in device coordinates
  ux: number;
  uy: number;
  uz: number; // up in device coordinates
}
```

To transform world vector `(e,n,u)`:

```text
deviceX = e*ex + n*nx + u*ux
deviceY = e*ey + n*ny + u*uy
deviceZ = e*ez + n*nz + u*uz
```

All projection helpers used by the overlay contain the `'worklet'` directive and avoid React/native APIs.

## 8. Preferred rotation-vector path

The overlay subscribes to Reanimated `SensorType.ROTATION`, with `interval: 'auto'` and `adjustToInterfaceOrientation: false`. “Auto” does not specify a fixed measured frequency.

An all-zero quaternion is ignored. New quaternions are compared with the previous quaternion using their dot product. If the dot product is negative, the incoming quaternion's sign is flipped so interpolation uses the equivalent shorter representation.

The filter then linearly blends components with `k = 0.5` and normalizes the result:

```text
qMixed = qPrevious + 0.5 * (signedQIncoming - qPrevious)
qFiltered = qMixed / length(qMixed)
```

This is normalized linear interpolation for small updates, not a full spherical interpolation implementation.

The project-specific Android mapping converts the reported quaternion as:

```text
x = reported.qx
y = -reported.qz
z = reported.qy
w = reported.qw
```

The rotation matrix then populates the east/north/up basis. A successful rotation update records `lastRotationAt` and selects source `rotation-vector`.

The mapping is explicitly documented in source as Android/Reanimated-specific. The same native file being reachable on iOS does not prove the axes are correct there. Orientation must be validated on each target platform/runtime combination.

## 9. Gravity and magnetic-field fallback

The component also subscribes to gravity and magnetic-field sensors. The fallback is evaluated when those readings change. If the rotation vector was updated within the last 500 ms, fallback does nothing.

Otherwise:

1. Negate gravity so the vector points up.
2. Low-pass the up vector with factor 0.2 after the initial sample.
3. Low-pass the magnetic vector with factor 0.1 after the initial sample.
4. Normalize up.
5. Compute east as `magnetic × up`, then normalize it.
6. Compute north as `up × east`.
7. Populate `Orientation` and select `gravity+compass`.

Near-zero/degenerate vectors return no orientation. The code does not guarantee that every device has working gravity and magnetometer streams. If all streams cease updating, there is no independent timer that continuously invalidates the last orientation/source; a stale view is possible.

The fallback is expected to be more sensitive to magnetic noise than a stable rotation-vector path. That expectation is an engineering interpretation of the filtering design, not a benchmark result.

## 10. Camera heading and tilt

From the orientation basis:

```text
cameraHeading = atan2(-ez, -nz)
cameraPitchDown = asin(clamp(uz, -1, 1))
```

Heading is clockwise from the sensor frame's north. Pitch is positive when the camera looks below the horizon.

An animated reaction reports orientation to JavaScript no more frequently than every 250 ms and only after a sensor source exists. React sensor state is updated only when heading or pitch changes by roughly one degree, or the source changes. The calibration callback itself still evaluates the reported observation.

## 11. Perspective projection

The overlay assumes a vertical field of view of 63 degrees. Its focal length in pixels is:

```text
focal = screenHeight / (2 * tan(verticalFov / 2))
```

For a route-frame offset `(dx,dz)`, object height `h`, phone height `eye`, and correction angle `b`:

```text
e0 = dx
n0 = -dz

e = e0*cos(b) + n0*sin(b)
n = n0*cos(b) - e0*sin(b)
u = h - eye

(deviceX, deviceY, deviceZ) = worldToDevice(e,n,u)
depth = -deviceZ

screenX = width/2  + focal*deviceX/depth
screenY = height/2 - focal*deviceY/depth
```

Points with depth below 0.3 m are rejected. Projection otherwise returns screen X, screen Y, and depth. It does not itself clamp every point to screen bounds; normal drawing clipping handles off-screen content.

The model has no measured camera intrinsics, lens distortion, stabilization crop, or dynamic preview-field-of-view compensation. The assumed height and FOV are therefore major sources of visual scale and ground-placement error.

## 12. Ground-arrow generation

`arrowsAhead()` receives route geometry and progress. It chooses slots on a fixed distance grid:

```text
firstSlot = floor((progress + 1.5) / spacing) + 1
distanceAtSlot = slot * spacing
spacing = 2.5 m
maximumCount = 10
```

Slots stop before `routeTotal - 1 m`. At each slot, the tangent is estimated using points at `distance - 0.8 m` and `distance + 0.8 m`, clamped to the route endpoints.

Each arrow is packed as four numbers:

```text
[x, z, directionX, directionZ, ...]
```

This representation avoids passing a tree of React marker components for every arrow. The AR screen memoizes arrows by geometry, arrival state, and `floor((progress + 1.5)/2.5)`. The same arrow positions remain in place as the user approaches them; passed slots drop out.

### Polygon construction

The normalized seven-point arrow is scaled by 0.8. For tangent `(fx,fz)`, the right vector is `(-fz,fx)`. Each polygon vertex is expanded into a route-plane point, projected at ground height zero, and appended to a Skia path.

If any vertex fails the near/behind-camera projection test, that arrow polygon is skipped. This avoids partially invalid polygons but can make arrows disappear near the clipping boundary rather than clipping them geometrically.

## 13. Skia rendering and projected markers

Arrows are grouped into three paths by planar distance from the displayed user: under 9 m, under 18 m, and the remaining range through 30 m. Positions below 0.8 m or above 30 m are skipped. The paths use amber fills and nearer white outlines, as specified in [design.md](design.md).

Turn and destination markers use `useAnimatedStyle()` with transforms and opacity. A hidden projection is moved far offscreen and given zero opacity. Visible markers scale by:

```text
scale = clamp(14 / depth, 0.55, 1.25)
```

Turn anchor height is 2.2 m; destination anchor height is 2.0 m. The marker container is 160 units wide with negative margins to align around its projected anchor.

`nextTurn()` finds the next interior vertex more than 0.5 m beyond progress whose absolute angle is at least 25 degrees. The screen refreshes turn selection in approximately 5 m progress bins and suppresses turns beyond 40 m. The shared instruction engine uses a 20-degree significant-turn threshold, so its textual maneuver and the AR marker can differ on shallow turns.

The destination marker is enabled below 200 m straight-line distance, with distance text rounded to 10 m. It is not the same distance as the remaining route length in the bottom HUD.

## 14. Automatic heading calibration

### Problem being estimated

GPS/route direction is geographic; the orientation sensor may be biased relative to true north. The estimator observes the difference between camera heading and a reference walking direction when the user is plausibly facing forward.

For each eligible observation:

```text
sampleOffset = wrap(cameraHeading - referenceBearing)
```

The estimate is a correction between frames. It does not prove the camera is aligned with a visually recognized street.

### Eligibility gates in the screen

| Gate                     | Current condition                                                                       |
| ------------------------ | --------------------------------------------------------------------------------------- |
| Walking                  | GPS speed at least 0.6 m/s                                                              |
| GPS quality              | Accuracy at most 25 m                                                                   |
| Route status             | Navigation exists, not arrived, not off-route, not `to-start`                           |
| Phone tilt               | Pitch between -15° and 60°                                                              |
| Course reference         | Use GPS course when available and speed at least 0.8 m/s                                |
| Route reference fallback | Route tangent must stay within 15° over look-back 4 m and look-ahead 8 m                |
| Looking-away rejection   | If already calibrated, reject discrepancy over 50° from the current corrected reference |

When the main walking/on-route/tilt gates fail, pending calibration samples are reset. A failed straightness or looking-away check returns without adding an observation. The accepted `learned` correction remains until component state is replaced; resetting samples does not clear it.

### Circular statistics

The estimator keeps a six-second window and requires at least 12 samples. For sample angles `v`:

```text
c = sum(cos(v))
s = sum(sin(v))
r = sqrt(c*c + s*s) / sampleCount
spread = sqrt(-2 * log(max(r, 1e-9)))
mean = atan2(s,c)
```

It accepts only when spread is at most 12 degrees. Circular statistics handle samples around the -180°/180° boundary correctly. At a nominal four observations per second, collecting 12 observations requires roughly several seconds of eligible updates, but there is no guaranteed calibration time.

### Applying an estimate

If no learned correction exists, the first accepted estimate is used. Otherwise, a new estimate must differ by more than 1.5 degrees before the screen moves halfway toward it using a wrapped angular difference.

The final correction supplied to projection is:

```text
northBearing = (learnedOffset ?? -declinationRadians) + manualNudgeRadians
```

Before learning, declination supplies a basic true/magnetic adjustment. After learning, the learned offset includes the observed frame discrepancy. Manual adjustment remains additive.

## 15. Manual correction and persistence

Horizontal pan changes nudge by `translationX / 4`, rounded to whole degrees. Vertical pan changes phone height by `translationY / 300`, clamped to 0.8–2.2 m and rounded to two decimals. The gesture uses `.runOnJS(true)` and updates React state; it is not part of the sensor-only UI-thread fast path.

The default height is 1.4 m. AsyncStorage key `ar.eyeHeight` is loaded on mount and accepted only within the allowed range. Gesture-end code attempts to persist the current height. Manual nudge and learned heading offset are not persisted.

Left/right buttons change nudge by five degrees. Reset restores height and manual nudge and removes the storage key; it does not reset `learned` or recreate the calibration estimator. Gesture persistence and reset semantics should be tested on-device, especially because the gesture object is rebuilt when its state dependencies change.

## 16. Position prediction and animation

V2 receives the shared displayed pose, usually snapped to the route while on route. When GPS speed is above 0.5 m/s, navigation is on route and not arrived, and geometry exists, it leads the display along the current route tangent:

```text
leadMetres = min(gpsSpeed, 2) * 0.9
displayX += tangentX * leadMetres
displayZ += tangentZ * leadMetres
```

The overlay interpolates X/Z toward the supplied position over 900 ms with linear timing. This makes updates appear more continuous between roughly one-second GPS readings.

It is a short forward display prediction, not full dead reckoning. It does not integrate inertial acceleration, maintain position through long GPS outages, or infer the actual path the camera took. On abrupt stops or corners, it can briefly lead the measured position.

North correction transitions over 300 ms. Eye-height changes are applied directly to a shared value. Sensor orientation itself is updated through the quaternion/fallback filters.

## 17. Direction hints and diagnostic signals

The path-side indicator targets a point 8 m ahead of current progress:

```text
trueBearing = atan2(aheadX - poseX, -(aheadZ - poseZ))
relativeBearing = wrap(trueBearing + northBearing - cameraHeading)
```

It appears when absolute bearing exceeds 40 degrees. Above 140 degrees, its copy says the path is behind the user. Otherwise it names the left/right side.

The tilt hint appears below `0.05 rad` downward pitch. GPS receives positive styling at accuracy ≤20 m. The compass warning uses heading accuracy <2 when available. These are UI heuristics, not universal sensor-quality standards.

The bottom HUD labels the shared session's heading source. The sensor readout labels the camera overlay's source. Debugging should inspect both rather than assuming a “Direction of travel” HUD label means the camera overlay has stopped reading motion sensors.

## 18. Permission, lifecycle, and data handling

The native screen requests camera permission when it can ask again, and the camera renders only in the granted branch. The no-destination wrapper prevents entering AR with no target. The browser resolver provides a non-camera fallback.

The navigation components do not capture photos, record video, or send camera frames to route providers. Route origin/destination coordinates are sent to public routing services. The host application's place/API requests use its existing authentication. AsyncStorage retains only the height preference from this AR calibration feature.

There is no explicit screen-focus/AppState controller around `CameraView` in this component, and the shared location hook does not stop its watchers on unmount. Native component teardown and navigation behavior need to be measured rather than assumed to release every resource at the desired moment.

The active destination and queue are held in memory. Ending camera navigation returns to the destination picker; it does not clear the destination. Final arrival Done clears it. Restart resets the engine but does not explicitly refetch a route in the V2 handler.

## 19. Failure modes and known gaps

| Condition                                 | Current consequence                                 | Engineering action to consider                                     |
| ----------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------ |
| Route request fails in native AR          | No dedicated error branch; loading copy can persist | Render explicit failure/retry/back state                           |
| Cancellation before backup routing starts | Shared routing promise can remain pending           | Add abort settlement and tests                                     |
| Missing/stale orientation streams         | Last orientation or “none” state can persist        | Add freshness gating and fallback UI                               |
| Poor GPS                                  | Smoothed/snapped placement can still be wrong       | Show fix age/accuracy and suppress overconfident overlay           |
| Magnetometer interference                 | Arrows may rotate away from the street              | Manual correction, validated calibration, source-quality reporting |
| Different camera crop/FOV                 | Position/scale mismatch                             | Device-specific intrinsics or calibrated preview mapping           |
| Slopes/stairs/variable holding height     | Flat-ground projection mismatch                     | Explicit limitation or a different tracking approach               |
| Shallow turn                              | Text engine and AR marker thresholds differ         | Deliberately align or explain thresholds                           |
| Failed reroute                            | Rerouting status may not clear                      | Track request success/failure explicitly                           |
| Initial user far from route               | Engine may stay in `to-start` without auto-reroute  | Add startup recovery distinct from joined-route deviation          |
| Reset alignment                           | Learned correction remains                          | Add a separate full calibration reset if required                  |
| Multi-stop transition                     | Learned screen state can remain across the next leg | Validate correction lifetime and route-change behavior             |

These gaps are derived from source review. They are not presented as reproduced device incidents.

## 20. Test coverage and validation plan

### Existing unit-test files

| File                                 | What its source tests exercise                                                                                                                                                          |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core/ar/projection.test.ts`         | World/device axes, centered points, perspective ground placement, heading changes, points behind camera, tilt, north correction, heading/pitch extraction, gravity/magnetic equivalence |
| `core/ar/pathArrows.test.ts`         | Fixed positions, passed-arrow removal, destination cutoff, turn location and side                                                                                                       |
| `core/ar/headingCalibration.test.ts` | Angle wrapping, stable offset learning, seam handling, inconsistent-sample rejection, recent-sample requirements                                                                        |
| `core/nav/poseFilter.test.ts`        | Shared location/heading filtering                                                                                                                                                       |
| `core/nav/navigationEngine.test.ts`  | Shared turn/progress/off-route logic                                                                                                                                                    |
| `core/route/geo.test.ts`             | Geographic conversion and route preparation                                                                                                                                             |

The tests establish behavior for controlled mathematical inputs. They do not test the real camera preview crop, actual OS sensor mapping, permission UX, background lifecycle, or physical alignment. TypeScript passed in the preceding review; this documentation task did not rerun unit tests or a device walk.

With dependencies already installed, developers can use:

```powershell
Set-Location D:\ipd\ipd27-ar-app
node node_modules/typescript/bin/tsc --noEmit --incremental false
node node_modules/vitest/vitest.mjs run
```

There is no `npm test` script in the combined manifest. The standalone navigator does expose one.

### Proposed device test matrix

| Test                 | Procedure                                                    | Evidence to record                                       |
| -------------------- | ------------------------------------------------------------ | -------------------------------------------------------- |
| Permission handling  | Deny, retry, permanently deny, then grant in OS settings     | Correct visible action and successful recovery           |
| Cardinal orientation | Face known north/east/south/west directions on an open route | Overlay direction and diagnostic heading                 |
| Rotation-vector path | Walk with a supported device                                 | Selected sensor source and orientation responsiveness    |
| Fallback path        | Use suitable hardware or controlled sensor test setup        | Gravity/magnetic source and stability                    |
| Calibration          | Walk straight with phone forward, then stop/look sideways    | Eligibility, sample acceptance, correction stability     |
| Manual nudge         | Apply ±5°, drag, reset                                       | Direction, magnitude, reset behavior                     |
| Height               | Adjust, leave, reopen                                        | Stored height and apparent ground placement              |
| Corners              | Walk left, right, shallow, and U-turn routes                 | Text/marker agreement and arrow continuity               |
| GPS degradation      | Test urban canyon/poor-fix conditions                        | Accuracy, stale behavior, route snapping                 |
| Reroute              | Leave a joined route for more than six seconds               | Request cadence, loading state, replacement route        |
| Route failure        | Deny network/provider response                               | Current loading/error gap and recovery path              |
| Background/resume    | Switch apps, lock screen, resume                             | Camera release, sensor freshness, battery/location state |
| Device variation     | Compare screen sizes, lenses, OS/runtime builds              | Projection scale and axis correctness                    |
| Itinerary            | Arrive, advance, finish                                      | New route, queue state, calibration lifetime             |

### Suggested measurement record

For each field run, record app commit/build, phone model, OS, SDK/runtime, route coordinates, weather/lighting, route-provider label, fix accuracy/age, sensor source, calibration delay, correction angle, lateral arrow error at known points, missed turns, reroute delay, frame-time observations, and battery/temperature changes. Mark subjective observations separately from measured quantities. No acceptance threshold is claimed as achieved in these documents.

## 21. Future implementation options

These are options for later work, not current capabilities:

1. Add explicit lifecycle and stale-sensor state handling.
2. Fix route cancellation and render AR route failures.
3. Calibrate camera intrinsics/preview crop per supported device.
4. Establish and test separate Android/iOS orientation adapters.
5. Add a complete calibration reset and user-accessible confidence explanation.
6. Introduce provider abstraction and backend caching without changing `WalkingRoute` consumers.
7. If physical anchoring is required, evaluate a tracked-AR architecture as a separate change; it cannot be obtained by relabeling this sensor overlay.
8. Add optical/depth features only with corresponding native runtime, privacy, performance, and field-validation work.

## 22. Sources

- [Native AR coordinator](../../../components/ar/ArNavigator.native.tsx)
- [Sensor and drawing implementation](../../../components/ar/ArOverlay.native.tsx)
- [Projection mathematics](../../../core/ar/projection.ts)
- [Arrow/turn placement](../../../core/ar/pathArrows.ts)
- [Calibration estimator](../../../core/ar/headingCalibration.ts)
- [Shared session](../../../hooks/useNavigationSession.ts), [location hook](../../../hooks/useLocation.ts), [location store](../../../store/locationStore.ts)
- [Routing](../../../services/routing.ts), [route query](../../../hooks/useRoute.ts), [rerouting](../../../hooks/useAutoReroute.ts)
- [Route wrapper](../../../app/nav/ar.tsx), [web fallback](../../../components/ar/ArNavigator.tsx)
- [Native configuration](../../../app.json), [manifest](../../../package.json), [Vitest configuration](../../../vitest.config.ts)
