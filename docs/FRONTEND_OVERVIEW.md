# Mobile App — Frontend Implementation Overview

_Codebase: `mobile-app/` · Snapshot date: 2026-08-11_

## 1. Stack

| Layer             | Choice                                                                                        |
| ----------------- | --------------------------------------------------------------------------------------------- |
| Framework         | [Expo](https://expo.dev) 54 (`expo-router` ~6, `newArchEnabled: true`)                        |
| Language          | TypeScript ~5.9, React 19.1 / React Native 0.81                                               |
| Routing           | `expo-router` (file-based, typed routes enabled)                                              |
| Styling           | NativeWind 4 (Tailwind for RN) + a small hand-rolled design-system layer                      |
| Server state      | TanStack Query 5 (`@tanstack/react-query`)                                                    |
| Client state      | Zustand 5 (two small stores: auth, saved-places)                                              |
| Forms             | `react-hook-form` + `@hookform/resolvers` + `zod`                                             |
| Auth/backend      | Supabase JS client (`@supabase/supabase-js`) for auth; a custom REST API (Axios) for app data |
| Animation/gesture | `react-native-reanimated` 4, `react-native-gesture-handler`, `@gorhom/bottom-sheet`           |
| Icons             | `@tabler/icons-react-native`                                                                  |
| Lists/perf        | `@shopify/flash-list`                                                                         |
| Maps              | `react-native-maps`                                                                           |
| App id            | `com.msiruot.app` ("msiruot")                                                                 |

Scripts: `expo start`, `expo lint`, `prettier` (+ `prettier-plugin-tailwindcss`), combined `code:check` / `code:fix`.

## 2. Directory layout

```
app/                     expo-router screens (file-based routing)
  (auth)/login, register
  (tabs)/home, search, saved, profile
  (tabs)/itinerary/      index, [id], generate, _layout
  (tabs)/place/[id]
  index.tsx              root redirect
  _layout.tsx            root providers + auth guard
components/
  primitives/            low-level design-system building blocks
  composed/               feature-level components built from primitives
  design-system.tsx       living showcase/reference screen for primitives
context/ThemeContext.tsx  light/dark theme provider (persisted)
store/                   zustand stores (authStore, savedStore)
services/                Axios calls to the backend REST API, one file per domain
hooks/                   TanStack Query hooks wrapping services, one file per domain
types/                   shared TS types/DTOs
constants/               colors.ts, theme.ts (design tokens)
lib/supabase.ts          Supabase client init
utils/                   small helpers (e.g. timeUtils)
```

## 3. Navigation & app shell

- **File-based routing** via `expo-router`, two top-level groups: `(auth)` (login/register) and `(tabs)` (main app).
- `app/_layout.tsx` is the composition root:
  - Wraps the tree in `ErrorBoundary → GestureHandlerRootView → QueryClientProvider → ThemeProvider → NavThemeProvider → BottomSheetModalProvider → Stack`.
  - Builds a `QueryClient` with `retry: 2`, `staleTime: 5min` as sane defaults (individual hooks override `staleTime` per resource).
  - **Auth guard**: a `useEffect` watches `isHydrated`/`isAuthenticated` from `authStore` and redirects between `(auth)` and `(tabs)` groups — this is the entire routing security model (no per-screen guards).
  - Splash screen is held (`preventAutoHideAsync`) until the auth store is hydrated (session restored from Supabase/SecureStore), then dismissed.
  - Theme is bridged into NativeWind via CSS variables: `Colors[scheme]` is converted to `--kebab-case` CSS vars and applied on the outermost `View` (`vars(...)` from `nativewind`), and the RN Navigation theme is synced from the same palette so both styling systems (Tailwind classes and `@react-navigation`) stay visually consistent.
- `app/(tabs)/_layout.tsx` defines 5 tabs (Home, Explore/search, Trips/itinerary, Saved, Profile) with a **custom `TabBar` component** (not the default RN Navigation tab bar), fade-only transitions between tabs, and `freezeOnBlur` for perf. `place/[id]` is registered as a tab-stack route but hidden from the tab bar (`href: null`), so it opens as a full-screen push from within a tab.
- Itinerary has its own nested stack (`(tabs)/itinerary/_layout.tsx`) with `index`, `[id]` (detail), and `generate` (AI itinerary creation flow).

## 4. Theming

- **Design tokens** live in `constants/colors.ts` (single source of truth, dark/light palettes with semantic names: `background`, `surface`, `surfaceRaised`, `primary`, `onSurface`, `error`, etc.) and are mirrored into a Tailwind-consumable JS file for `tailwind.config.js`.
- `context/ThemeContext.tsx` provides `colorScheme` + `toggleTheme`, defaults to the OS scheme, persists the user's explicit choice to `AsyncStorage` (`@theme` key), and blocks rendering until the stored value is read (avoids a flash of the wrong theme).
- Components can consume the palette two ways: NativeWind's `dark:` classes driven by CSS vars, or importing `Colors[colorScheme]` directly for inline styles/`react-navigation` theming — both patterns are used side by side across the codebase.

## 5. Design system (`components/primitives` + `components/composed`)

Two-tier component architecture:

- **Primitives** (`components/primitives/`): unopinionated, reusable building blocks — `AppText`, `AppButton`, `AppCard`, `AppChip`, `AppBadge`, `AppInput`, `AppIcon`, `AppScreen`, `AppSection`, `AppAccordion`, `SkeletonBox`, and state components `EmptyState`/`ErrorState`/`LoadingState`. These enforce a constrained set of variants (e.g. `AppText` only accepts predefined `variant`/`color` props rather than arbitrary styles) and bake in details like Reanimated press-scale + haptics on `AppCard`.
- **Composed** (`components/composed/`): feature-specific components assembled from primitives — `PlaceCard` (+ `PlaceCardSkeleton`), `PlaceDetailSkeleton`, `ReviewCard`/`ReviewSheet`, `RecoCard`, `TransportCard`/`TransportStrategySheet`, `FiltersSheet`/`FilterChipGroup`, `PreferencesSheet`, `SearchBar`, `TabBar`, `ThemeChip`/`ThemeIcon`, `BadgeRow`, `MediaStrip`, `RatingRow`, `ScoreBar`, `PriceIndicator`, `ReputationCard`.
- `components/design-system.tsx` is a living showcase screen exercising every primitive/variant — effectively a manual visual-regression / Storybook substitute reachable in-app.
- Sheets (`FiltersSheet`, `PreferencesSheet`, `ReviewSheet`, `TransportStrategySheet`) are built on `@gorhom/bottom-sheet`, mounted through the single app-wide `BottomSheetModalProvider` in the root layout.

## 6. State management

Two distinct layers, deliberately separated:

1. **Server state — TanStack Query.** All backend data (places, itineraries, reviews, recommendations, transport, user/meta) is fetched via one **hook file per domain** in `hooks/`, each wrapping calls from the matching file in `services/`. Query keys are structured arrays (e.g. `['places', 'search', params]`), `staleTime` is tuned per resource (e.g. 10 min for place detail, 60s for search results with `placeholderData: keepPreviousData` for smooth pagination/filtering). Mutations exist per domain (`useCreateReview`, `useSavePlace`, `useUpdateProfile`, `useAddItineraryPlace`, etc.).
2. **Client/local state — Zustand**, kept intentionally minimal:
   - `authStore`: session/user/`isAuthenticated`/`isHydrated`, plus a side-effect wiring block that registers the store's token getter and 401-handler with the Axios client (`configureApiInterceptors`) — done this way specifically to avoid a circular import between `services/api.ts` and the store.
   - `savedStore`: an optimistic `Record<placeId, boolean>` map for the bookmark/save toggle, with `toggleSaved` (optimistic local update), `syncSavedPlaces` (bulk-hydrate from a backend list), and `isSaved` — decouples the "is this place saved" UI state from waiting on query refetches.

Domain hook inventory:

| File                    | Hooks                                                                                                                                                 |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `usePlaces.ts`          | `usePlace`, `usePlaces` (search vs. filter-browse dispatch), `useNearby`                                                                              |
| `usePlaceDetails.ts`    | `usePlaceThemes`, `usePlaceFacilities`, `usePlaceMedia`, `usePlaceReviews`, `usePlaceTransport`                                                       |
| `useSavedPlaces.ts`     | `useSavedPlaces`, `useSavePlace`, `useUnsavePlace`                                                                                                    |
| `useItineraries.ts`     | `useItineraries`, `useItinerary`, `useCreateItinerary`, `useDeleteItinerary`, `useItineraryPlaces`, `useAddItineraryPlace`, `useRemoveItineraryPlace` |
| `useRecommendations.ts` | `usePersonalized`, `useHiddenGems`, `useItinerary` (AI generation)                                                                                    |
| `useCommunity.ts`       | `usePlaceReviews`, `useCreateReview`, `useUpdateReview`, `useDeleteReview`, `useIncrementHelpful`                                                     |
| `useTransport.ts`       | `useStrategies`                                                                                                                                       |
| `useUser.ts`            | `useMe`, `usePreferences`, `useReputation`, `useUpdateProfile`, `useUpdatePreferences`                                                                |
| `useMeta.ts`            | `useThemes`, `useCategories`, `useAreas`, `useFacilities`                                                                                             |
| `useActivity.ts`        | `useLogActivity`                                                                                                                                      |

## 7. Networking & auth

- **Auth** goes directly through Supabase (`lib/supabase.ts` client + `services/auth.ts` `AuthService`: `signUp`, `signIn`, `signOut`, `getSession`, `initializeAuthListener`). The listener restores the session on boot and subscribes to Supabase auth-state changes, pushing every change into `authStore`.
- **App data** goes through a single Axios instance (`services/api.ts`):
  - `baseURL` from `EXPO_PUBLIC_API_URL` env var, 60s timeout (sized for AI itinerary-generation calls).
  - Request interceptor injects `Authorization: Bearer <supabase access_token>` via a `tokenGetter` callback (not a direct store import, to prevent circular deps).
  - Response interceptor watches for `401` and calls back into `authStore.clearSession()`, which the root-layout auth guard then turns into a redirect to `/login`.
  - Every `services/*.ts` file is a thin, typed wrapper around one REST resource (`places.ts`, `itineraries.ts`, `reviews.ts`, `recommendations.ts`, `transport.ts`, `users.ts`, `meta.ts`, `activity.ts`), returning `ApiSuccess<T>`/`PaginatedResponse<T>` shaped responses from `types/api.ts`.

## 8. Screens (current surface area)

| Route                             | Purpose                                                                   |
| --------------------------------- | ------------------------------------------------------------------------- |
| `(auth)/login`, `(auth)/register` | Supabase email/password auth                                              |
| `(tabs)/home`                     | Landing/dashboard tab                                                     |
| `(tabs)/search`                   | Place search & filter (text search + category/area filter browse)         |
| `(tabs)/place/[id]`               | Place detail — themes, facilities, media, reviews, transport, save toggle |
| `(tabs)/saved`                    | Bookmarked places                                                         |
| `(tabs)/itinerary/index`          | List of the user's itineraries                                            |
| `(tabs)/itinerary/[id]`           | Itinerary detail — add/remove places                                      |
| `(tabs)/itinerary/generate`       | AI-assisted itinerary generation flow                                     |
| `(tabs)/profile`                  | Profile, preferences, reputation                                          |

## 9. Notable patterns worth preserving

- Strict primitive/composed split keeps screens declarative and pushes styling decisions into the design-system layer rather than ad hoc inline styles.
- Domain-partitioned `services/` + `hooks/` pairing makes the API surface easy to navigate and keeps React Query concerns (caching, staleness) out of the raw fetch layer.
- Deliberate avoidance of circular imports between `services/api.ts` and `store/authStore.ts` via the `configureApiInterceptors` indirection.
- Theming is unified across three different styling mechanisms (NativeWind classes, inline `Colors[scheme]` styles, and `@react-navigation` theme) from one token source.
- Optimistic local "saved" state (`savedStore`) decoupled from server cache to keep the bookmark toggle instant.

## 10. Gaps / things not yet covered here

- No test files were found under `mobile-app/` (no `__tests__`, `.test.ts(x)`) — testing strategy is undocumented/likely absent.
- No explicit error/telemetry reporting service (e.g. Sentry) wired in beyond the local `ErrorBoundary`.
- Route-level auth guard is global (redirect-based) rather than per-route — acceptable given the app is mostly gated behind auth already.
