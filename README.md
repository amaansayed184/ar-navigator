# Urban Explorer · Tourism and AR Navigator

Urban Explorer is an Expo mobile app for finding nearby food spots, saving places, and planning trips. Choose **Get Here** on a place or start an itinerary to preview a walking route. On a phone, follow it on a 3D map or through arrows drawn over the rear-camera view.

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

Expo Router defines the screens. TanStack Query handles caching and retries for tourism data, and Zustand holds client state. Both navigation views use the same route geometry. The 3D view uses React Three Fiber. The camera view uses position and orientation readings to project guidance onto a Skia overlay.

### What happens after you select a destination

The route preview fixes a starting coordinate so each new location reading can update progress without triggering a fresh directions request. The app asks OSRM for a walking route. If OSRM fails or takes more than four seconds, the app also asks Valhalla and uses the first successful response. Both responses are converted to the same list of coordinates and maneuvers. [Route selection](hooks/useRoute.ts) · [Routing service](services/routing.ts)

During guidance, the navigation engine tracks progress along the path and selects the upcoming turn. A sustained deviation can trigger a new route from the current position. The 3D scene fetches roads and building outlines separately, so missing scenery can leave the walking route usable. [Navigation engine](core/nav/navigationEngine.ts) · [Rerouting](hooks/useAutoReroute.ts) · [Map scenery](services/osmScene.ts)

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
