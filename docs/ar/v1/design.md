# V1 — Design Specification

**Experience:** 3D walking navigation\
**Snapshot:** 28 October 2026\
**Related:** [Overview](README.md) · [Technical features](technicalfeatures.md)

This document explains the current V1 interface and the reasoning supported by its structure. Dimensions and colors below are taken from source. Proposed refinements are labeled explicitly; they are not claims about completed UI work. React Native dimensions are logical layout units unless stated otherwise.

## 1. Design objective

The screen should answer four questions with minimal interpretation:

1. What action comes next?
2. Where am I relative to the route?
3. How far is the destination?
4. Is the location/direction estimate trustworthy enough to follow?

The 3D scene supplies spatial context. The top card supplies the next action. The bottom card supplies trip progress and controls. Location and heading labels make uncertainty visible instead of implying that smooth animation equals precise tracking.

The visual emphasis is on the route, user position, and destination. Buildings and roads are deliberately simplified and lower contrast so they explain the city without competing with the guidance.

## 2. Information architecture

```mermaid
flowchart TD
    A[Navigation destination list] --> D[Route preview]
    B[Place detail: Navigate] --> D
    C[Itinerary: Navigate stops] --> D
    D --> E[V1: 3D navigation]
    D --> F[V2: camera navigation]
    E --> G[Follow view]
    E --> H[Overview view]
    G --> I[Arrival overlay]
    H --> I
    I --> J[Next itinerary stop]
    I --> K[Done]
    I --> L[Navigate again]
```

The combined app's route preview is a dedicated screen, not a tab. V1 occupies `/nav/navigate`. The standalone app instead exposes V1 directly in its Navigate tab. The geometry and visual composition are shared in concept, while navigation entry and exit destinations differ.

## 3. Shared route-preview design

The preview is the user's opportunity to inspect the trip before entering a moving view.

| Region           | Current composition                                   | Purpose                                                 |
| ---------------- | ----------------------------------------------------- | ------------------------------------------------------- |
| Upper 42%        | Leaflet route map                                     | Show start, destination, route shape, and live location |
| Top-left         | 42-unit circular back control                         | Return without committing to navigation                 |
| Lower sheet      | Surface-colored panel overlapping map by 24 units     | Separate readable route details from map content        |
| Heading          | Destination name, up to two lines; optional address   | Confirm the selected place                              |
| Summary          | Walking icon, duration, distance, recalculate control | Communicate route size and refresh origin               |
| Primary action   | **Start 3D navigation**, large full-width button      | Launch V1                                               |
| Secondary action | **Navigate with AR camera**                           | Launch V2                                               |
| Step list        | Maneuver icon and instruction rows                    | Allow advance review of the route                       |
| Attribution      | Provider label and OSM attribution                    | Identify data origin                                    |

Loading, GPS waiting, and route errors replace route-dependent content. When waiting for GPS, the preview includes `LocationStatus`, which can expose permission or location errors and a retry action.

The preview's dark map is produced by filtering raster tiles in CSS. It is not a separate authored dark cartographic style. Native uses a WebView; web uses an iframe. Live position updates are injected without rebuilding the whole map document on each fix.

## 4. Active navigation composition

```text
┌─────────────────────────────────────┐
│ Safe-area inset                     │
│ ┌─────────────────────────────────┐ │
│ │ Maneuver icon  NEXT              │ │
│ │               Turn left onto…   │ │
│ │               20 m · Then…       │ │
│ └─────────────────────────────────┘ │
│ Streets/buildings loading status    │
│                                     │
│          Simplified 3D city          │
│        Floating next-turn sign      │
│             Route ribbon            │
│            User chevron             │
│       Destination pin / label       │
│                                     │
│ ┌─────────────────────────────────┐ │
│ │ 8 min · 620 m                 X │ │
│ │ to Destination                  │ │
│ │ ━━━━━━━━━ progress ──────────── │ │
│ │ GPS ±… m    Heading: …          │ │
│ │ Overview   Simulate walk*       │ │
│ └─────────────────────────────────┘ │
│ Safe-area inset                     │
└─────────────────────────────────────┘
* Simulation control is browser-only.
```

The top overlay starts at `safeArea.top + 8`, with 16-unit side margins. The bottom overlay uses the same side margins and sits at `safeArea.bottom + 12`. Overlay containers use `pointerEvents="box-none"` so their empty areas do not unnecessarily intercept input.

The screen requests tab-bar hiding when navigation is active. In the combined app it is already a separate navigation route; the tab-bar setting also reflects the screen's origin in the standalone tab-based implementation.

## 5. Visual hierarchy

### 5.1 Next-action card

`NavInstructionCard` is the primary reading target. It uses:

- A 56 × 56 maneuver tile with a 32-unit icon.
- A small **NEXT** or **OFF ROUTE** label.
- An 18-unit semibold instruction style, limited to two lines.
- A distance line with optional “Then …” preview.
- A surface background, outline border, 24-unit radius, and large theme shadow.

The instruction adds a street name only for left/right/slight turns when a nearby provider maneuver supplies one. Rejoin guidance uses a warning-colored icon tile. Arrival-related guidance uses the error/red token as a destination cue; the completed-arrival state separately uses green.

The top card is text-backed guidance. A floating arrow in the scene should not be the user's sole way to understand a turn.

### 5.2 Bottom trip card

The bottom card emphasizes remaining time and distance, followed by the destination name. Its progress bar is 6 units high. Status chips identify GPS accuracy, heading source, simulation, and rerouting.

The end control is a 44 × 44 red circle with an accessible “End navigation” label. **Overview / 3D follow** changes the camera mode. **Simulate walk / Stop simulation** is exposed only in a browser.

The displayed ETA is a simple walking estimate. It should be described as approximate because it is calculated differently from the provider duration shown in preview.

### 5.3 Arrival overlay

Arrival adds a full-screen black scrim at 45% opacity and a centered card with a maximum width of 360. A green 64-unit circular flag reinforces completion. The card shows:

- **DESTINATION REACHED**.
- The destination's name.
- **Next stop: …** when a queued stop exists, otherwise **Done**.
- A secondary **Navigate again** action.

The arrival card overlays the existing scene rather than navigating to a separate completion page. This preserves context and makes the next-stop transition direct.

## 6. Color system

### 6.1 Interface palette

| Role                     | Dark      | Light     |
| ------------------------ | --------- | --------- |
| App background           | `#0d0f12` | `#faf8f4` |
| Card surface             | `#141720` | `#ffffff` |
| Primary guidance         | `#f59e0b` | `#d97706` |
| Main card text           | `#e2e8f0` | `#1e293b` |
| Muted text               | `#64748b` | `#64748b` |
| Outline                  | `#252d3d` | `#e2ddd6` |
| Success                  | `#10b981` | `#059669` |
| Error/destination UI cue | `#ef4444` | `#dc2626` |

### 6.2 City palette

The V1 screen defines a separate scene palette because roads, buildings, and atmosphere have different visual roles from interface surfaces.

| Scene role     | Dark      | Light     |
| -------------- | --------- | --------- |
| Ground         | `#171b24` | `#ebe6dc` |
| Major roads    | `#3a4359` | `#ffffff` |
| Minor roads    | `#313950` | `#f7f4ee` |
| Paths          | `#2a3143` | `#ddd6ca` |
| Buildings      | `#454f68` | `#d6cfc3` |
| Sky/background | `#0d0f12` | `#dfe6ee` |

The scene's destination pin uses fixed `#ef4444`. The GPS halo uses fixed blue `#3b82f6`. These constants are actual implementation details; the current AR/navigation code does not route every visual value through the global theme tokens.

## 7. Typography and spacing

| Style     | Font size / line height | Main use                                |
| --------- | ----------------------- | --------------------------------------- |
| `titleLG` | 28 / 34, weight 700     | Destination-discovery heading           |
| `titleMD` | 22 / 29, weight 600     | Destination and remaining-time emphasis |
| `titleSM` | 18 / 25, weight 600     | Next maneuver                           |
| `bodyMD`  | 14 / 21                 | Distance and supporting content         |
| `bodySM`  | 13 / 20                 | Destination/address details             |
| `labelMD` | 12 / 17                 | Compact chips                           |
| `labelSM` | 11 / 15                 | NEXT, status, attribution               |

The spacing scale is 4, 8, 12, 16, 20, 24, 32, and 48. The main card radius is 24; pill controls use a full radius. UI typography comes from the existing primitive components and theme. The standalone app's font setup should not be assumed to be identical to the combined app's asset/font setup.

## 8. 3D scene design

### 8.1 Ground, roads, and buildings

Roads are flat strips of class-dependent width. Buildings are simple extrusions of OSM footprint polygons. Their purpose is orientation: recognize street shape and surrounding masses without requiring photorealistic models.

The ground sits below roads, and road classes have slightly different vertical offsets to reduce visual interference. Building material is rough and slightly transparent. There are no facade textures, terrain elevations, interior floors, moving vehicles, or pedestrians.

### 8.2 Route ribbon

The guidance ribbon is approximately 3.2 m wide in scene units. Chevrons scroll forward along it, making the direction readable even before the user moves. The portion behind progress disappears, while the far portion fades over the default 250 m look-ahead range.

Depth testing is disabled so the route is not hidden by buildings. This is a readability tradeoff: it can expose route graphics through geometry. The ribbon is not an obstacle-clearance visualization.

### 8.3 User marker

The user marker is a directional chevron, backed by a white circular base and a translucent blue accuracy halo. The halo scales with reported accuracy and remains visible even when nearby geometry would otherwise obscure it.

The displayed marker is snapped onto the route under on-route conditions. That reduces GPS wobble but means the marker's exact rendered position is not always the raw location reading.

### 8.4 Turn and destination markers

The next significant turn receives a floating extruded arrow. The destination receives a red pin, a pulsing ground ring, and a faint vertical beam. A projected destination label sits in a separate native overlay and clamps horizontally to keep its text readable near screen edges.

The label is hidden when its projection is outside the relevant view bounds or after arrival. V1 does not currently render an off-screen destination edge arrow in its active screen.

## 9. Camera behavior and motion

### Follow mode

The camera targets a position 18 m behind and 12 m above the user, looking approximately 14 m ahead. The displayed pose is smoothed before it drives the camera. Angular interpolation follows the shortest angular path so crossing north does not spin the view around.

### Overview mode

The camera computes route bounds and fits them using the smaller of horizontal and vertical field of view. This matters on portrait screens, whose horizontal view is narrow. The camera remains slightly angled rather than looking perfectly straight down.

### Motion roles

| Motion                  | Function                                            | Current mechanism                                  |
| ----------------------- | --------------------------------------------------- | -------------------------------------------------- |
| User movement smoothing | Reduce jumps between GPS readings                   | Exponential interpolation per frame                |
| Camera transitions      | Preserve spatial continuity between positions/modes | Exponential position and look-target interpolation |
| Ribbon chevrons         | Express route direction                             | Shader time uniform                                |
| Turn sign bobbing       | Keep turn cue perceptible                           | Sine motion                                        |
| Destination spin/ring   | Identify the endpoint                               | Per-frame rotation and pulse                       |
| Progress bar            | Summarize completed distance                        | Width based on engine progress                     |

There is no explicit reduced-motion branch in these V1 scene components. A proposed refinement is to retain navigational position updates while suppressing decorative spin, bobbing, and chevron movement when reduced motion is requested.

## 10. State and feedback specification

| Situation            | Current feedback                                         | Design implication                                            |
| -------------------- | -------------------------------------------------------- | ------------------------------------------------------------- |
| No destination       | `NoDestination` screen                                   | No empty 3D canvas                                            |
| GPS not ready        | “Waiting for your location…”                             | Distinguishes location from rendering delay                   |
| Route loading        | “Preparing the 3D route…”                                | Prevents a blank main screen                                  |
| Route failure        | Full-screen `ErrorState` with Retry                      | Provides an explicit recovery action                          |
| Surroundings loading | “Loading streets & buildings…” above scene               | Route can remain available while context loads                |
| Surroundings failure | “Map surroundings unavailable — showing the route only.” | Degrades the optional context rather than blocking navigation |
| Not yet on route     | “Head to the start”                                      | Distinct from leaving an already joined route                 |
| Off route            | Warning card and rejoin distance                         | User receives immediate guidance before reroute finishes      |
| Reroute requested    | “Rerouting…” status                                      | Signals a pending replacement route                           |
| Simulation           | Explicit simulated-walk chip                             | Avoids confusing a demo with live movement                    |
| Arrival              | Modal completion card                                    | Requires a clear next action                                  |

## 11. Accessibility and layout review

Implemented controls have text labels or accessible names for important actions such as End, Back, and Recalculate. Destination names are truncated or constrained in several overlays. Safe-area margins keep core controls away from system UI.

Remaining validation work includes large text, screen-reader reading order, long translated instructions, contrast in sunlight, narrow-device card overlap, and handling of very long next-stop names. The 3D canvas alone has no semantic description of its full spatial content; the textual HUD is essential.

The current view does not expose user orbit/zoom controls. Follow and Overview are the intended camera interactions. Avoid documenting pinch-to-zoom or free camera exploration as completed features.

## 12. Proposed refinements

These are design recommendations, not implemented changes:

1. Add a persistent, explicit location-error action to the V1 waiting screen.
2. Separate approximate ETA wording from provider route-duration wording.
3. Provide a reduced-motion setting for decorative 3D movement.
4. Test floating overlays with maximum font scaling and long names.
5. Expose a clear “Resume destination” behavior after End, since the destination remains selected.
6. Add a stale-GPS indicator so a visually smooth frozen position does not look live.
7. Explain the final connector to an off-road destination when access is uncertain.

## 13. Design acceptance checklist

This checklist is a proposed review plan, not a record of completed testing.

- [ ] A first-time user can identify the next turn without interpreting the 3D marker alone.
- [ ] Follow and Overview preserve orientation without abrupt camera jumps.
- [ ] The ribbon remains distinguishable in both light and dark palettes.
- [ ] GPS accuracy, heading source, and simulation status remain readable.
- [ ] Surroundings failure leaves usable route guidance.
- [ ] Long destination/street names do not overlap controls.
- [ ] Arrival and next-stop actions remain reachable with large text.
- [ ] The app gives a clear way back from every loading/error state.
- [ ] Outdoor contrast and native frame stability have been checked on target hardware.

## 14. Sources

- [V1 screen and city palette](../../../app/nav/navigate.tsx)
- [Route preview](../../../app/nav/route.tsx)
- [HUD, controls, and arrival](../../../components/composed/NavHud.tsx)
- [Scene and camera](../../../components/three/NavScene.tsx)
- [City](../../../components/three/City.tsx)
- [Ribbon](../../../components/three/RouteRibbon.tsx)
- [Markers](../../../components/three/Markers.tsx)
- [Colors](../../../constants/colors.ts) and [theme](../../../constants/theme.ts)
