# V2 — Design Specification

**Experience:** camera AR walking navigation\
**Snapshot:** 28 October 2026\
**Related:** [Overview](README.md) · [Technical features](technicalfeatures.md)

This document describes the current native camera-overlay interface. It distinguishes implemented interactions from suggested improvements. Layout dimensions use React Native logical units; physical arrow dimensions are in route-frame metres.

## 1. Design objective

V2 should connect a walking instruction to the space visible through the phone while keeping the instruction understandable when alignment is imperfect. The camera remains the dominant background. Near-field arrows indicate the route direction, and text cards provide a reliable explanation of what the app intends.

The design must communicate uncertainty. GPS accuracy, compass quality, calibration state, and sensor source are visible because the overlay is generated from measurements that may disagree with the scene. A visually stable arrow is not evidence of accurate physical placement.

## 2. Screen hierarchy

```text
┌─────────────────────────────────────┐
│ Safe-area inset                     │
│ ┌─────────────────────────────────┐ │
│ │ NEXT · Turn right onto…         │ │
│ │ 18 m                            │ │
│ └─────────────────────────────────┘ │
│ GPS ±… m   Calibration status       │
│ Compass warning / rerouting         │
│ Sensor source · heading · tilt      │
│                                     │
│          LIVE REAR CAMERA           │
│       Floating turn badge           │
│      Perspective ground arrows      │
│  Side hint              Destination │
│         Tilt-down hint              │
│                                     │
│        Adjustment reset    ↶   ↷    │
│ ┌─────────────────────────────────┐ │
│ │ ETA · remaining distance      X │ │
│ │ Destination and progress        │ │
│ │ GPS and heading-source chips    │ │
│ └─────────────────────────────────┘ │
│ Safe-area inset                     │
└─────────────────────────────────────┘
```

The camera occupies the whole screen. The top HUD begins at `safeArea.top + 8`, with 16-unit side margins. The bottom HUD uses the same side margins and ends at `safeArea.bottom + 12`. The path-direction hint appears near 45% of screen height on the appropriate side. The tilt hint is positioned 38% above the bottom edge.

The overlay itself uses `pointerEvents="none"`; interaction is handled by the surrounding gesture layer and explicit controls. This prevents projected arrows and destination labels from blocking camera-area adjustment gestures.

## 3. Entry and permission design

The shared route preview offers **Navigate with AR camera**. The route wrapper first checks whether a destination exists. Without one, it renders `NoDestination` rather than opening an unexplained camera screen.

The native component obtains camera permission state and automatically requests access when it is allowed to ask again. Until the state is available, it displays a loading indicator. If access is denied:

- The title is **Camera permission needed**.
- The description explains that the camera shows walking arrows.
- The action is **Allow camera** when another permission request is possible.
- Otherwise the action is **Use 3D navigation**.

The permanently-denied state currently does not include a direct OS-settings link. Adding one would be a proposed enhancement. The browser component separately explains that camera AR runs on the phone and offers V1.

There is no surface-scan, reticle-placement, or “Ground detected” stage in this version.

## 4. Camera background and visual layers

### 4.1 Camera preview

`CameraView` uses the rear camera and fills its container. It is memoized so routine HUD updates do not require recreating the preview component. No capture button or recording flow is present in navigation.

### 4.2 Ground arrows

The arrows use an amber fill with white outlines for nearer groups. They follow the route tangent and are projected in perspective, so closer arrows appear larger and farther arrows appear smaller.

| Distance group         | Fill                    | Outline                               |
| ---------------------- | ----------------------- | ------------------------------------- |
| Near: under 9 m        | `rgba(245,158,11,0.95)` | White, 2-unit stroke                  |
| Mid: 9 m to under 18 m | `rgba(245,158,11,0.8)`  | White at 70% opacity, 1.5-unit stroke |
| Far: 18–30 m           | `rgba(245,158,11,0.55)` | None                                  |

The core produces up to ten arrows at 2.5 m route-distance intervals. The renderer additionally culls arrows closer than 0.8 m or farther than 30 m in planar distance from the displayed user. Those are different limits: route distance controls placement; planar distance controls rendering.

The arrow mesh is a seven-vertex 2D polygon projected from a horizontal ground plane. Its scale factor is `0.8`; this is not a promise that every visible arrow measures exactly 0.8 m in each dimension. The normalized shape extends differently along its width and length.

### 4.3 Turn badge

A circular amber badge, 56 × 56, with a 3-unit white border contains the turn icon. Its virtual anchor is 2.2 m above the assumed ground. The screen exposes a turn marker only when the next qualifying turn is within 40 m along the route.

The marker uses the turn angle's sign for left/right. It is an icon marker, not a 3D volumetric sign and not a surface anchor.

### 4.4 Destination marker

The destination marker combines a red map pin, a dark translucent label, a white place name, and pale red distance text. It is enabled when straight-line destination distance is below 200 m. The label is at most 160 units wide, with the name constrained to one line.

The marker's virtual anchor is 2.0 m above the assumed ground. Its distance text is rounded to 10 m increments before formatting. It is not guaranteed to align with a real doorway or business sign.

## 5. Text HUD

V2 reuses the instruction, bottom, and arrival cards from V1. This gives both modes a consistent vocabulary and allows users to understand the same route through either presentation.

The top instruction card shows the maneuver and distance, with a street name when available. The bottom card shows ETA, remaining route distance, destination name, progress, GPS accuracy, and the shared heading-source label. It has an End control but no Overview or Simulate buttons in V2.

The active camera screen also includes a compact sensor readout:

- Overlay sensor source.
- Corrected heading in degrees.
- Tilt in degrees.
- Applied correction in degrees.

This readout supports road testing. Its current presence is an implementation fact; it is not a necessary end-user interaction. A future release could put it behind a diagnostic toggle after replacing it with simpler confidence feedback.

## 6. Status language and uncertainty

| Signal           | Display                                          | Trigger/meaning                                 |
| ---------------- | ------------------------------------------------ | ----------------------------------------------- |
| GPS              | `GPS ±N m`                                       | Rounded reported location accuracy              |
| Good GPS styling | Green outline/text                               | Accuracy at or below 20 m                       |
| Not calibrated   | “Walk ahead to calibrate · or drag the arrows”   | No learned correction has been accepted         |
| Calibrated       | “Direction calibrated · drag to adjust”          | A learned correction exists                     |
| Compass weak     | Figure-eight prompt                              | Reported heading accuracy exists and is below 2 |
| Reroute          | “Rerouting…”                                     | Shared reroute hook initiated recalculation     |
| Sensor source    | Gyro + compass / Compass only / No motion sensor | Overlay sensor pipeline's selected source       |

The “calibrated” state is sticky for the component's current learned value. Losing eligibility clears pending calibration samples but does not automatically remove the accepted correction. It is therefore not a continuously revalidated visual-quality guarantee.

The GPS threshold is a presentation threshold, not a tested accuracy requirement. A displayed 20 m uncertainty can still be large relative to a pavement or intersection.

## 7. Alignment interactions

### 7.1 Horizontal drag

Dragging across the camera changes manual yaw correction at approximately one degree per four horizontal layout units. The drag records the starting correction and adds the gesture translation. This rotates the projected route relative to the sensor frame.

It does not move the GPS location, alter the walking route, or measure the actual street direction. The user supplies the visual judgment.

### 7.2 Vertical drag

Vertical translation changes assumed phone height by `translationY / 300` metres, clamped to `0.8–2.2 m` and rounded to two decimals. This changes where ground-plane graphics appear in perspective.

The default is `1.4 m`. The height preference is stored under `ar.eyeHeight` in AsyncStorage. The code attempts to save it when the gesture ends. This is a geometric calibration control, not camera zoom.

### 7.3 Rotation buttons

Two circular 46 × 46 controls provide explicit 5-degree adjustments:

- **Turn arrows left** subtracts 5 degrees.
- **Turn arrows right** adds 5 degrees.

The buttons have accessibility labels. They offer a predictable alternative to a free drag.

### 7.4 Reset chip

When manual correction differs from zero or height differs from the default, a chip shows the current angle, height, and “reset.” Reset sets the manual correction to zero, restores height to 1.4 m, and removes the saved height key.

Reset does not clear the automatically learned heading correction. If a product flow requires a complete recalibration reset, that needs a separate implementation.

## 8. View-direction assistance

### Path outside the camera view

The component looks approximately 8 m ahead on the route and compares that direction with the corrected camera heading. When the absolute bearing exceeds 40 degrees, it shows a side indicator:

- A left or right arrow in a 52-unit circle.
- Text saying the path is to that side.
- If the absolute bearing exceeds 140 degrees, text saying **Turn around: the path is behind you**.

This indicator is based on a look-ahead route point. It is not a general-purpose screen-edge clamp for the destination, and it is not the V1 destination-label mechanism.

### Tilt hint

When downward camera pitch is below `0.05 radians` (about 2.9 degrees), the overlay displays **Tilt the phone down a little to see the arrows**. The hint's opacity is driven on the UI thread.

There is no corresponding implemented “tilt up” hint for an excessively downward-facing phone. Such a state should be included in usability testing.

## 9. Motion and rendering design

The orientation path responds to sensor changes without waiting for a full React rerender. GPS-driven user coordinates glide over 900 ms with linear timing. North correction transitions over 300 ms. Marker movement uses transforms and opacity.

The arrows occupy fixed route-distance slots. As progress advances, passed slots disappear and new forward slots are added. This reduces the appearance that the entire arrow chain is sliding forward with the user.

Automatic calibration is updated conservatively: once an estimate differs enough from the current value, the screen moves halfway toward the new estimate. That reduces visible correction jumps, but it also means a wrong estimate can take time or manual intervention to correct.

The code does not contain a measured frame-rate guarantee. It also does not include a dedicated reduced-motion branch for all camera-overlay effects. The intended benefit of the architecture is less JavaScript-thread work during orientation changes; this still requires device profiling.

## 10. Light and dark themes

The camera background naturally varies with the environment. Text cards and control surfaces use the existing app palette; ground arrows remain fixed amber and white in both themes.

| Role                 | Dark                           | Light     |
| -------------------- | ------------------------------ | --------- |
| Card/control surface | `#141720`                      | `#ffffff` |
| Main card text       | `#e2e8f0`                      | `#1e293b` |
| Primary UI accent    | `#f59e0b`                      | `#d97706` |
| Success              | `#10b981`                      | `#059669` |
| Warning              | `#f59e0b`                      | `#d97706` |
| Ground arrows        | Amber `#f59e0b`, varying alpha | Same      |
| Destination pin      | `#ef4444`                      | Same      |

Cards separate text from unpredictable camera imagery. Near arrows receive white strokes to improve edge visibility. These choices do not substitute for testing under glare, dusk, textured pavements, and low-contrast scenes.

## 11. Failure and fallback design

| Failure                        | Current behavior                                          | Remaining design work                                 |
| ------------------------------ | --------------------------------------------------------- | ----------------------------------------------------- |
| Browser                        | Explicit native-camera fallback                           | No native AR claim for web                            |
| Camera denied                  | Permission explanation or V1 action                       | Add settings shortcut if desired                      |
| Route failure during native AR | No dedicated error branch                                 | Add visible retry/back controls                       |
| Missing motion source          | Sensor readout can say “No motion sensor”                 | Suppress misleading placement and offer V1 explicitly |
| Poor compass                   | Warning plus manual correction                            | Validate when warning should persist or escalate      |
| GPS becomes stale              | Last state can remain visible                             | Add age-based stale-location feedback                 |
| Reroute fails                  | Rerouting label may remain until route data changes       | Add explicit failure and retry state                  |
| App loses focus                | No explicit camera focus/AppState controller in component | Verify suspension, resource release, and resume       |

These gaps matter because camera guidance should clearly distinguish “still calculating” from “cannot currently guide.”

## 12. Accessibility and interaction testing

Implemented rotation and End controls have accessible labels. The text instruction makes the route understandable without interpreting arrows alone. Full-screen permission fallback provides a simple action.

Required validation remains: text scaling, screen-reader focus, control placement on small phones, sunlight readability, one-handed reach, direction text overlap, gesture discoverability, and very long destination names. Manual dragging is not an adequate sole control for all users; the explicit rotation buttons help, but height adjustment currently has no equivalent stepper.

The design should not imply that the user must watch the camera continuously while walking. A proposed product refinement is to make switching back to V1 easy from the active AR screen, especially when visual alignment is poor.

## 13. Proposed refinements

1. Add a route-error panel with Retry and Return to preview.
2. Add a complete recalibration action that clears learned and manual offsets deliberately.
3. Expose height adjustment through a small accessible control as well as dragging.
4. Replace permanent sensor numbers with a simple confidence indicator outside diagnostic mode.
5. Add stale-GPS and sensor-unavailable states that reduce reliance on the overlay.
6. Validate camera lifecycle on blur, background, lock, and resume.
7. Add a direct V1 switch during active camera navigation.
8. Test contrast and text scaling before considering the camera interface production-ready.

## 14. Design acceptance checklist

The following are proposed checks, not completed results.

- [ ] The user can enter AR without being told to scan a nonexistent surface detector.
- [ ] Permission-denied states have a usable alternative.
- [ ] Arrows, turn marker, and destination marker are visually distinct.
- [ ] Manual adjustments are discoverable and reversible.
- [ ] Calibration wording does not imply visual localization.
- [ ] The user can identify the next action from the instruction card alone.
- [ ] Left/right/behind hints match actual camera orientation on target hardware.
- [ ] The UI remains readable against bright and dark camera backgrounds.
- [ ] Long names, large fonts, and small screens do not hide End or next-stop actions.
- [ ] Missing GPS, missing sensors, route failure, and background/resume are tested explicitly.

## 15. Sources

- [Native AR screen](../../../components/ar/ArNavigator.native.tsx)
- [Overlay and marker styles](../../../components/ar/ArOverlay.native.tsx)
- [Browser fallback](../../../components/ar/ArNavigator.tsx)
- [Shared HUD](../../../components/composed/NavHud.tsx)
- [Arrow placement](../../../core/ar/pathArrows.ts)
- [Heading calibration](../../../core/ar/headingCalibration.ts)
- [Colors](../../../constants/colors.ts) and [theme](../../../constants/theme.ts)
