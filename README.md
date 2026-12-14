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

## Run locally

You need Node.js and npm, credentials for the app's Supabase project, and access to the separately maintained tourism API. For native map builds, supply the Google Maps SDK key for your project.

1. Clone this repository and install the locked dependencies with `npm ci`.
2. Copy [the example environment file](.env.example) to `.env`. Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`. Set `GOOGLE_API_KEY` before building native maps.
3. Start the tourism API on port 3000. With `EXPO_PUBLIC_API_URL=auto`, the app uses the Expo server's hostname and appends `:3000/api/v1`. To use a hosted API, set the full base URL including `/api/v1`.
4. Run `npm run dev` to start Metro on port 8082. Open the printed Expo URL on a phone on the same Wi-Fi using a compatible development build. To compile an Android build locally, use `npm run android` with an Android development environment.

The default discovery location is D. J. Sanghvi College (19.1071, 72.8371), configured by `EXPO_PUBLIC_MOCK_LOCATION=true`. For connection issues, check that the phone can reach Metro and the tourism API's `/health` endpoint. Keep local credentials in the ignored `.env` file.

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
