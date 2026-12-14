# Urban Explorer · Tourism and AR Navigator

Urban Explorer is an Expo mobile app for finding nearby food spots, saving places, and planning trips. Choose **Get Here** on a place or start an itinerary to preview a walking route. On a phone, follow it on a 3D map or through arrows drawn over the rear-camera view.

## Tech stack

| Layer | Technologies | Role in Urban Explorer |
| --- | --- | --- |
| App runtime | Expo SDK 58, React Native 0.88.1, React 19.3, TypeScript 6 | One typed application serves native screens and the browser demo. Expo Router maps files under `app/` to screens. |
| Interface | NativeWind 4, Tailwind CSS 3, React Native Gesture Handler | Shared color tokens style both screen components and utility classes. Gesture handlers support interactions such as dragging AR arrows into alignment. |
| Remote data and local state | Axios, TanStack Query 5, Zustand 5 | Axios sends authenticated API requests. Query hooks cache server results. Zustand stores hold the selected destination, itinerary queue and location readings. |
| Authentication | Supabase Auth, Supabase JavaScript client 2 | The app restores the user's session and supplies its access token to the tourism API client. |
| Maps and routing | React Native Maps, Expo Location, OSRM, Valhalla, Overpass | The preview displays the route on a map. Location readings drive progress, the routers supply walking directions, and Overpass supplies street and building geometry. |
| 3D rendering | Three.js 0.180, React Three Fiber 9, Expo GL | The renderer draws the city scene, route ribbon and moving position marker in a local coordinate system measured in metres. |
| Camera AR | Expo Camera, React Native Skia 2.14, Reanimated 4.7 | The camera supplies the live image. Reanimated processes orientation updates and Skia draws the projected guidance. |
| Development and builds | Vitest 5, TypeScript, ESLint, Expo development client, EAS Build | Unit tests exercise navigation maths independently of device sensors. EAS defines development and internal preview builds. |

Dependency ranges, resolved package versions and build profiles are recorded in the repository. [Package manifest](package.json) · [Lockfile](package-lock.json) · [EAS profiles](eas.json)

## From discovery to directions

```mermaid
flowchart TD
    Explore[Explore nearby food] --> Place[View place details]
    Saved[Saved places] --> Place
    Place -->|Get Here| Preview[Preview walking route]
    Trip[Choose itinerary stops] --> Preview
    Preview --> Map[3D walking map]
    Preview --> Camera[Camera AR guidance]
```

### Try a first trip

1. Sign in and open **Explore**. Choose a nearby food spot and open its details to see photos, ratings and reviews. Save the place if you want to return to it later.
2. Tap **Get Here**. The preview shows the walking path, estimated time, distance and turn list. For a multi-stop trip, open an itinerary and start guidance from its ordered stops.
3. Choose a view from the preview. Both views use the same route and turn instructions. When you arrive at an itinerary stop, the arrival screen lets you continue to the next one.

| Walking view | What you see | How to use it |
| --- | --- | --- |
| 3D map | A route ribbon through streets and buildings, a position marker and the next turn | Use the follow view for the upcoming turn or switch to the overview to see the whole route. In a browser, use the simulation control to walk the route on screen. |
| Camera AR | Arrows projected over the rear-camera feed, a turn sign and a destination marker | Grant camera access on a phone. Drag horizontally to align the arrows with the street or vertically to adjust their apparent height. Alignment depends on the position fix and the phone's orientation sensors. |

## How the app gets its data

```mermaid
flowchart LR
    App[Expo mobile app] -->|Sign in and restore session| Auth[Supabase Auth]
    App -->|Authenticated requests| API[Tourism API]
    API --> Data[Places, reviews and itineraries]
    App -->|Walking directions| OSRM[OSRM foot routing]
    App -.->|Fallback directions| Valhalla[Valhalla pedestrian routing]
    App -->|Roads and buildings for 3D view| OSM[OpenStreetMap via Overpass]
```

The tourism API and the public routing services have separate clients. For tourism requests, an Axios interceptor attaches the current session token and invokes the app's unauthorized handler on HTTP 401. The query retry policy allows one retry for a network failure, HTTP 408, HTTP 429 or a server error. A cancelled query stops immediately. [API client](services/api.ts) · [Query retry policy](utils/queryPolicy.ts)

### What happens after you select a destination

The route preview fixes a starting coordinate so each new location reading can update progress without triggering a fresh directions request. The app asks OSRM for a walking route. If OSRM fails or takes more than four seconds, the app also asks Valhalla and uses the first successful response. Both responses are converted to the same list of coordinates and maneuvers. [Route selection](hooks/useRoute.ts) · [Routing service](services/routing.ts)

During guidance, the navigation engine tracks progress along the path and selects the upcoming turn. A sustained deviation can trigger a new route from the current position. The 3D scene fetches roads and building outlines separately, so missing scenery can leave the walking route usable. [Navigation engine](core/nav/navigationEngine.ts) · [Rerouting](hooks/useAutoReroute.ts) · [Map scenery](services/osmScene.ts)

## Inside the navigation engine

```mermaid
flowchart TD
    Route[Walking route coordinates] --> Geometry[Segment lengths and cumulative distance]
    GPS[Location fixes and compass] --> Pose[Filtered position and travel heading]
    Geometry --> Progress[Project position onto the route]
    Pose --> Progress
    Progress --> Turns[Turn instruction and remaining distance]
    Progress --> Arrows[Sample arrow positions along the path]
    Turns --> Scene[3D map and guidance panel]
    Arrows --> Project[Project route points into camera pixels]
    Sensors[Phone orientation and eye height] --> Project
    Project --> Overlay[Skia overlay on the camera feed]
```

**From GPS to progress.** Latitude and longitude are converted to local metres, with east along positive X and north along negative Z. The pose filter gives more weight to accurate fixes. It uses a recent direction of travel while walking and can fall back to a smoothed compass heading when stationary. The geometry code projects the position onto a route segment and returns two distances. Distance *along* the path measures progress around bends. Distance *across* the path measures how far the walker has strayed. [Geographic conversion](core/route/geo.ts) · [Pose filter](core/nav/poseFilter.ts) · [Route geometry](core/route/geometry.ts)

**From a bend to an instruction.** The engine classifies the signed change in direction between segments. For example, a 12° bend counts as continuing forward, a 35° right bend becomes “Bear right,” and a 90° right bend becomes “Turn right.” Its output includes the active instruction, distance to the next waypoint, remaining route distance and arrival state. Both walking views can consume this output. [Navigation engine](core/nav/navigationEngine.ts)

**From metres to camera pixels.** The app samples up to ten arrow positions at fixed 2.5-metre intervals along the path. Each arrow takes its direction from the path immediately around that point, so arrows follow a corner as it comes into view. The overlay uses the phone's rotation quaternion, with gravity and magnetic-field readings as a fallback, to express each point relative to the camera. A perspective projection uses depth and focal length to place it on screen. Reanimated worklets update the overlay on the UI thread, so turning the phone can move the arrows between GPS fixes without a React render for every frame. [Arrow placement](core/ar/pathArrows.ts) · [Projection maths](core/ar/projection.ts) · [Native overlay](components/ar/ArOverlay.native.tsx)

The camera image is the background. Arrow placement assumes a ground plane and an adjustable phone height. GPS drift can shift the path sideways, and a heading error can rotate the whole overlay even when the route coordinates are correct.

## Run locally

You need Node.js and npm, credentials for the app's Supabase project, and access to the separately maintained tourism API. For native map builds, supply the Google Maps SDK key for your project.

1. Clone this repository and install the locked dependencies with `npm ci`.
2. Copy `.env.example` to `.env` and fill in the settings below. On Windows, run `Copy-Item .env.example .env`. Keep local credentials in the ignored `.env` file.
3. Start the tourism API on port 3000, or configure the URL of a hosted API.
4. Run `npm run dev` to start Metro on port 8082. Open the printed Expo URL on a phone on the same Wi-Fi using a compatible development build. To compile an Android build locally, use `npm run android` with an Android development environment. For the browser demonstration, run `npm run web` and choose 3D navigation.

### Environment settings

| Setting | How the app uses it |
| --- | --- |
| `EXPO_PUBLIC_API_URL` | With the default `auto`, the app takes Metro's hostname and uses `http://<host>:3000/api/v1`. For a hosted backend, enter its full base URL including `/api/v1`. |
| `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Enter the project URL and public anon key for the Supabase project used by the tourism API. After sign-in, the app attaches the session token to API requests. |
| `EXPO_PUBLIC_MOCK_LOCATION`, `EXPO_PUBLIC_MOCK_LAT`, `EXPO_PUBLIC_MOCK_LNG` | The example pins discovery and navigation to D. J. Sanghvi College at `19.1071, 72.8371`. With mock mode enabled, the marker stays there as you walk, while the phone's compass can still rotate the view. |
| `GOOGLE_API_KEY` | The native build configuration reads this key for Google Maps. Walking directions come from the separate routing services shown above. |

### Troubleshooting a first run

| Symptom | What to check |
| --- | --- |
| The phone loads the app, but places fail to load | With `auto`, open `http://<computer-LAN-IP>:3000/health` in the phone's browser. If it is unreachable, check the backend process and port access. If the API returns 401, sign in again and check that the app and API use the same Supabase project. |
| Places load, but the route preview fails | Check the starting position and destination coordinates, then retry with internet access. The phone contacts the public walking routers directly. A healthy tourism API only verifies the discovery side of the flow. |
| The camera option opens an explanation in the browser | Use the 3D simulation for a desktop demo. Open a native build on a phone to exercise camera permission, heading and arrow alignment. |

## Find your way around the code

| Area | Start here |
| --- | --- |
| Screens and route entry points | [Expo Router screens](app/), [place details](screens/place/), [navigation routes](app/nav/) |
| Fetching and session state | [Hooks](hooks/), [services](services/), [stores](store/) |
| Walking guidance and rendering | [Navigation calculations](core/), [camera components](components/ar/) |
| Design and implementation history | [3D and camera navigation design](docs/ar/README.md), [validation snapshot](docs/VALIDATION.md) |

## Development checks

```sh
npx tsc --noEmit
npx vitest run
npm run lint
```

The tests cover route geometry, navigation state, AR projection, authentication transport and query behavior. Use a physical phone for camera permissions, map gestures and sensor alignment.
