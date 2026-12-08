# V2 — Camera AR Walking Navigation

**Snapshot:** 28 October 2026\
**Implementation reference:** combined application, `ipd27-ar-app`\
**Companion documents:** [Design](design.md) · [Technical features](technicalfeatures.md) · [Documentation index](../README.md)

## 1. Purpose

V2 presents walking guidance over the phone's live rear-camera preview. Small amber arrows indicate the upcoming path, a floating sign identifies a turn, and a red pin identifies a nearby destination. The user also sees the same text instructions, remaining distance, ETA, and arrival controls used by V1.

The camera supplies the visual background. GPS supplies geographic position, while motion sensors supply the camera's orientation. The implementation mathematically projects route points onto the screen. It does not inspect the camera image to identify streets, buildings, ground surfaces, or landmarks.

This distinction determines the accuracy users should expect. The arrows can appear aligned with the street when GPS, orientation, assumed phone height, and route data agree. That alignment can deteriorate when any of those inputs is wrong.

## 2. Current capabilities

| Capability                   | Implemented behavior                                                                     |
| ---------------------------- | ---------------------------------------------------------------------------------------- |
| Live view                    | Rear-camera preview using `expo-camera`                                                  |
| Route guidance               | Same OSRM/Valhalla route and navigation engine as V1                                     |
| Ground arrows                | Up to ten fixed-distance arrow positions ahead of progress                               |
| Perspective                  | Route-relative positions projected using sensor orientation and an assumed field of view |
| Fast rendering path          | Skia paths and Reanimated shared values on the UI thread                                 |
| Preferred orientation        | Rotation-vector sensor with normalized quaternion smoothing                              |
| Fallback orientation         | Filtered gravity plus magnetic field when rotation readings are stale                    |
| Automatic heading adjustment | Learns a consistent camera-heading offset while walking under eligibility conditions     |
| Manual alignment             | Horizontal drag and 5-degree buttons rotate guidance                                     |
| Ground-height adjustment     | Vertical drag changes assumed phone height; the height preference is saved               |
| View guidance                | Tilt-down hint and left/right/behind path indicators                                     |
| Recovery                     | Shared off-route detection and reroute request logic                                     |
| Itineraries                  | Next-stop arrival action through the combined destination queue                          |
| Browser behavior             | Explanatory fallback with a link to 3D navigation                                        |

## 3. What V2 is and is not

V2 is a sensor-driven camera overlay. Its position and orientation inputs are independent of the actual camera pixels.

| Question                                               | Current answer                                                             |
| ------------------------------------------------------ | -------------------------------------------------------------------------- |
| Does it use ARCore/ARKit surface tracking?             | No                                                                         |
| Does the user scan or tap a detected floor?            | No                                                                         |
| Does it create physical-world anchors?                 | No                                                                         |
| Does it use visual positioning or recognize buildings? | No                                                                         |
| Does it understand obstacles or pedestrians?           | No                                                                         |
| Are arrows hidden behind real objects?                 | No; there is no depth-based occlusion                                      |
| Is phone height measured?                              | No; default is 1.4 m, adjustable by the user                               |
| Is camera calibration device-specific?                 | No; vertical field of view is assumed to be 63 degrees                     |
| Is a camera recording uploaded for navigation?         | No recording/upload path appears in the inspected navigation components    |
| Does route computation require network access?         | Yes, unless a usable response remains in the current in-memory query cache |

The separate `ar-guiding-poc` browser project does contain WebXR hit testing and anchors. Those features belong to that prototype and are not part of this V2 implementation. Older instructions about “Ground detected,” placing a route, or re-aligning a tracked floor do not describe the current native V2 screen.

## 4. User journey

1. Choose a place in the combined app, open a place-detail navigation action, or start navigation for itinerary stops.
2. Review the shared walking route.
3. Tap **Navigate with AR camera**.
4. Grant camera permission. If permission is permanently blocked, the current permission screen offers V1 as an alternative.
5. Wait for GPS and route state if they are still loading.
6. Hold the phone in portrait orientation and tilt it enough to include the ground ahead.
7. Walk forward while facing the path. The screen prompts “Walk ahead to calibrate · or drag the arrows.”
8. If alignment is poor, drag horizontally or use the left/right rotation buttons. Drag vertically to adjust apparent ground placement.
9. Follow the instruction card and near-field arrows. If the path is outside the view, follow the side indicator.
10. On arrival, continue to the next stop, finish, or restart navigation.

No ground-scan stage is required. The overlay becomes available from sensor and route state.

## 5. User-visible states

| State                           | What appears                                     | User response                                       |
| ------------------------------- | ------------------------------------------------ | --------------------------------------------------- |
| No destination                  | Shared no-destination screen                     | Choose a destination                                |
| Browser environment             | “AR camera runs on your phone”                   | Use V1 or a native app build                        |
| Camera permission unresolved    | Loading indicator                                | Wait for permission state                           |
| Camera denied, can ask again    | Explanation and **Allow camera**                 | Grant access                                        |
| Camera denied, cannot ask again | Explanation and **Use 3D navigation**            | Continue with V1 or change OS permission separately |
| Waiting for route/GPS           | Camera and loading/status UI when permitted      | Wait or return to route preview                     |
| Direction not calibrated        | Calibration prompt and status pills              | Walk facing forward or adjust manually              |
| Weak compass                    | Figure-eight calibration prompt                  | Move away from interference and recalibrate         |
| Camera too level                | “Tilt the phone down a little to see the arrows” | Tilt down slightly                                  |
| Path outside view               | Left/right indicator or turn-around text         | Reorient toward the path                            |
| Off route                       | Shared rejoin instruction and rerouting status   | Rejoin or await a fresh route                       |
| Arrived                         | Completion card                                  | Next stop, Done, or Navigate again                  |

There is a known error-state gap: the native AR screen does not render a dedicated `routeQ.isError` branch. A failed initial route can leave loading copy visible. This is documented as a limitation, not as working recovery UI.

## 6. System architecture

```mermaid
flowchart TD
    A[Destination + GPS] --> B[Walking route]
    B --> C[Local route geometry]
    D[Filtered GPS pose] --> E[Shared navigation engine]
    C --> E
    E --> F[Arrow positions, turn, destination]
    G[Rotation / gravity / magnetic sensors] --> H[Orientation worklets]
    H --> I[Perspective projection]
    F --> I
    J[Heading correction + phone height] --> I
    I --> K[Skia arrows and animated markers]
    L[Rear camera preview] --> M[Visible AR screen]
    K --> M
    E --> N[Text HUD and arrival]
    N --> M
    H --> O[Throttled calibration observations]
    O --> J
```

The JavaScript side manages application state, route queries, navigation decisions, and slower calibration updates. The UI-thread side reads orientation, projects arrow vertices, builds paths, and moves markers. Camera-frame pixels are not passed into the navigation engine.

## 7. Relationship to V1

Both versions share the walking route, destination queue, local coordinate system, pose filter, progress engine, street-name association, reroute hook, instruction card, bottom card, and arrival card.

V1 uses the shared pose to drive a virtual camera looking at a 3D map. V2 needs the actual phone camera's orientation, so it adds a separate rotation/gravity/magnetic sensor pipeline. The bottom HUD's “Heading” label describes the shared navigation-session heading source; the V2 sensor readout describes the overlay's orientation source. These are different measurements and can legitimately differ.

V2 does not load the V1 Overpass city scene. Both modes still use the same route preview before launch.

## 8. Platform scope

The combined app declares Expo 57, React Native 0.86.3, Skia 2.6.2, Reanimated 4.5.1, and Expo Camera 57-series dependencies. The standalone app uses older SDK 54 dependencies. A native build must contain compatible versions of the camera, sensor/worklet, and drawing modules.

The orientation conversion explicitly follows the Android/Reanimated rotation-vector mapping used in this project. A `.native.tsx` entry point exists for both Android and iOS, but that is not evidence that iOS heading conventions have been validated. Browser V2 intentionally renders a fallback rather than attempting camera AR.

## 9. Accuracy and limitations

- **Position is GPS-based.** Smoothing reduces visual movement but cannot recover a correct sidewalk position from a wrong fix.
- **Camera direction is sensor-based.** Nearby metal, sensor availability, and device-specific conventions affect alignment.
- **Calibration is conditional.** The algorithm needs usable movement, GPS accuracy, orientation, and consistent observations. A calibration label means the estimator accepted samples, not that the scene was visually verified.
- **Ground is assumed flat.** Steps, slopes, and changes in holding height can make arrows float or sink.
- **Field of view is assumed.** Different camera lenses, preview crops, and devices can change apparent scale and position.
- **No obstacle detection exists.** Route arrows are guidance graphics, not a judgment that the visible physical space is clear.
- **The destination marker is near-field only.** It appears below 200 m; distant navigation relies on the HUD and route arrows.
- **Lifecycle requires further work.** Shared location watchers are not automatically stopped by leaving the screen, and the AR component does not add an explicit focus/AppState camera lifecycle controller.
- **Mock mode is limited.** It pins GPS with unknown speed/course, so movement-gated automatic calibration does not behave like a real walk.

## 10. Verification approach

The repository contains tests for projection directions, ground placement, hidden points behind the camera, fallback orientation, fixed arrow positions, turn selection, and heading calibration. These verify mathematical behavior with controlled inputs. They do not prove real-world registration accuracy.

A practical device validation should record the phone model, OS, native build, route, GPS accuracy, sensor source, correction angle, time until calibration, alignment at turns, and behavior when the app is backgrounded. Test both rotation-vector and fallback paths where hardware permits. See [technicalfeatures.md](technicalfeatures.md) for exact cases and parameter values.

## 11. Source guide

| Responsibility                             | Source                                                                  |
| ------------------------------------------ | ----------------------------------------------------------------------- |
| Route wrapper                              | [app/nav/ar.tsx](../../../app/nav/ar.tsx)                               |
| Native screen and calibration coordination | [ArNavigator.native.tsx](../../../components/ar/ArNavigator.native.tsx) |
| Browser fallback                           | [ArNavigator.tsx](../../../components/ar/ArNavigator.tsx)               |
| Sensors, drawing, marker projection        | [ArOverlay.native.tsx](../../../components/ar/ArOverlay.native.tsx)     |
| Coordinate and projection mathematics      | [projection.ts](../../../core/ar/projection.ts)                         |
| Arrow and turn placement                   | [pathArrows.ts](../../../core/ar/pathArrows.ts)                         |
| Heading estimator                          | [headingCalibration.ts](../../../core/ar/headingCalibration.ts)         |
| Shared navigation session                  | [useNavigationSession.ts](../../../hooks/useNavigationSession.ts)       |
