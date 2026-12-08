# Product Requirements Document — Tourism Discovery App

## 1. Product Vision

A smart, curated travel companion for Mumbai that helps users discover, plan, and navigate tourist experiences — personalized to their taste, budget, and schedule. The app must feel like a premium editorial product, not a clone of Google Maps or TripAdvisor.

---

## 2. Target User

- Tourists visiting Mumbai (domestic + international)
- Local explorers who want to discover hidden gems beyond the obvious
- Trip planners who need structured, time-aware itineraries

---

## 3. Core Product Goals

1. **Discovery** — Surface the right place for the right user at the right time using the AI recommendation engine.
2. **Planning** — Let users generate and manage AI-powered itineraries.
3. **Navigation** — Provide multi-modal transport guidance (metro, bus, taxi, walk) with real cost estimates.
4. **Personalization** — Learn user preferences over time through behavior, reviews, and explicit settings.
5. **Community** — Let users contribute reviews and validate place information.

---

## 4. Feature Set

### 4.1 Authentication

- Sign in / Sign up via Supabase Auth (email + password)
- Persistent session via Supabase JWT stored in `expo-secure-store`
- Auto-redirect on session expiry
- Onboarding preference setup after first sign-in

### 4.2 Home / Discover Screen

- Personalized recommendations feed (infinite scroll) from `GET /recommendations/personalized`
- "Near You" horizontal section from `GET /places/nearby`
- "Hidden Gems" dedicated section from `GET /recommendations/hidden-gems`
- Map overlay with place pins (toggle view)
- Category filter chips
- "Search this area" when map is panned
- Skeleton loading — never spinners on main content
- Log view activity on every place card impression

### 4.3 Explore / Search Screen

- Full-text search across place names and descriptions (`GET /places?q=`)
- Filter sheet: sort (recommended, nearest, top rated), budget level, theme filter, transport type
- Paginated results list with FlashList
- Empty state with helpful prompt

### 4.4 Place Detail Screen

- Full-bleed hero image carousel (or placeholder if no media)
- Place name, category, area, short description
- Metadata row: rating, review count, distance, price level (`₹` symbols), visit duration range
- Badges: Hidden Gem 💎, Verified ✓, Family Friendly 👨‍👩‍👧, Wheelchair ♿
- Theme chips with strength scores (visualized as small score bars)
- Facility chips (parking, wifi, etc.)
- Transport section: nearby hubs + "Get Strategies" button
- Transport Strategy cards: top 3 mode-diverse routes (time, cost, mode icon, overall score badge)
- Opening hours (parsed and displayed as today's status)
- About section: full description + best time to visit + noise level
- Media gallery strip
- Reviews section (paginated)
- Save / Unsave button with optimistic UI
- "Navigate" deep-link to Google Maps
- Log view activity on mount

### 4.5 Transport Strategy Sheet

- Triggered from Place Detail
- Shows top 3 strategy cards with: mode icon, route description, total time, cost estimate, overall score badge
- "Best Value" / "Fastest" / "Comfortable" labels based on ranking
- Each card opens Google Maps directions to that transport hub

### 4.6 Itinerary Screen

- List of saved itineraries
- "Generate with AI" CTA — opens a flow:
  1. Set date + start time
  2. Set pace (relaxed / medium / fast)
  3. Optionally pre-select themes
  4. Call `GET /recommendations/itinerary`
  5. Show animated "generating..." state
  6. Display result + option to save
- Saved itinerary detail: timeline view with ordered stops, times, durations, transport between stops
- Delete itinerary

### 4.7 Saved Places Screen

- Grid or list of bookmarked places
- Quick unsave with swipe gesture
- Empty state with Explore CTA

### 4.8 Profile Screen

- Avatar + display name + email
- Reputation card: local score, contributions count, verified badge
- Preferences: preferred transport, budget level, walking limit, notifications toggle
- Theme toggle (dark / light)
- My Reviews link
- Sign out

### 4.9 Onboarding

- First-launch flow after sign-up
- Step 1: Pick favourite themes (multi-select chip grid)
- Step 2: Set transport preference + budget
- Step 3: Enable location permission
- Saves to `PUT /users/me/preferences`
- Skippable, can be revisited from Profile

---

## 5. Non-Functional Requirements

### Performance

- Tab switches must be instant — no screen remount on every tab press
- Place card list must handle 50+ items without frame drops (FlashList)
- Images must show blurhash placeholder instantly while loading
- API calls must have skeleton loading states, never full-screen spinners

### Navigation & Gestures

- Back gesture (swipe right) must work on all stack screens
- Bottom sheet dismiss via swipe must feel native
- Tab bar must not flicker or reload screens on re-tap

### Animations

- All interactive elements must have a tactile press response (scale + haptic)
- Screen entry animations: subtle fade + translateY
- Bottom sheets: smooth spring entrance
- Skeleton shimmer: horizontal gradient sweep

### Offline / Error Handling

- Network errors must show inline error states, not crash
- Stale data must be shown while refetching in background
- Auth errors must silently redirect to login without showing raw error messages

---

## 6. Out of Scope (for now)

- Push notifications
- Real-time itinerary adaptation
- Collaborative itineraries
- Ticket booking
- Multi-city support
- Audio guides
