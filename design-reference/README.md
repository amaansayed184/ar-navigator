# Handoff: Urban Explorer — Mobile App Design System & Screens

## Overview

Urban Explorer is a personalized-tourism discovery app for Mumbai (React Native + Expo Router + Expo Go target). This bundle contains the full design system (tokens + primitive/composed components) and every composed screen flow, built and click-through-verified as HTML/React prototypes.

## About the Design Files

**The files in this bundle are design references built in HTML/React (Babel-in-browser, not a real RN app)** — interactive prototypes proving out layout, states, and flow, not production code to copy verbatim. The task is to **recreate these designs in a real Expo/React Native + Expo Router project**, translating:

- `<div>`/`<span>` → `View`/`Text`/`Pressable`
- inline CSS objects → `StyleSheet.create` (values/tokens carry over 1:1, see Design Tokens below)
- `overflow-x:auto` rows → `FlatList`/`ScrollView horizontal`
- the hand-rolled tab/route switching in `index.html` → `expo-router` `Tabs`/`Stack`
  See the "Suitable Expo Go primitives" section below for specific native-component recommendations already agreed with the user.

## Fidelity

**High-fidelity.** Exact colors, type scale, spacing, radius, and shadow tokens are defined in `tokens/*.css` and used consistently across every component and screen — recreate pixel-faithfully using these values, not approximations.

## Design System — Components

Located in `components/<group>/<Name>.jsx` (+ `.d.ts` for props, `.prompt.md` for usage notes). Each is a small, composable primitive — recreate each as its own RN component with the same prop contract.

- **Typography** — `AppText`: the only text-rendering component; 9 variants (display, titleLG/MD/SM, bodyLG/MD/SM, labelMD/SM), 7 semantic colors.
- **Buttons** — `AppButton`: variants primary/secondary/ghost, sizes sm/md/lg, disabled state, press-scale feedback (scale to 0.96, no springs/bounce).
- **Cards** — `AppCard`: universal container, variants default/flat/outlined, optional onPress with press-scale.
- **Chips & Badges** — `AppChip` (modes: filter [toggleable, active state], tag [display-only], score [tag + numeric %]); `AppBadge` (variants: gem/verified/family/accessible — icon + label pill).
- **Inputs** — `AppInput`: surface-fill background, focus glow (not underline style).
- **Feedback** — `SkeletonBox`: shimmer loading placeholder (1s left-to-right shimmer), replaces spinners everywhere.
- **Composed** (product-specific molecules) —
  - `PlaceCard` (layout: list/featured) — image, name, category · distance, rating, price level, gem/verified badges.
  - `TransportCard` — mode icon, time, cost, optional match score.
  - `ScoreBar` — animated labeled percent bar (theme-match visualization).
  - `RatingRow` — single-line ★ rating (count).
  - `ThemePicker` — reusable multi-select wrapping chip grid (built from AppChip); shared by Onboarding and Profile → Preferences. Props: `themes: string[]`, `selected: string[]`, `onToggle: (theme) => void`.

**Known source-level fixes already applied** (carry these into the RN recreation — they were real bugs, not stylistic choices):

- `AppChip`, `AppButton`, `AppBadge` text must never wrap inside their pill/label — use `numberOfLines={1}` on the RN `Text` and `flexShrink: 0` on the row container.
- JSX entity escaping (e.g. `·`) is only valid in literal JSX text, never inside a template-string expression — irrelevant in RN/TS but noted in case template strings are reused for copy.
- `PlaceCard`'s `list` layout renders gem/verified badges **below** the title/meta line (stacked), not beside it — an earlier side-by-side layout crushed long place names into ellipsis too aggressively.

## Design Tokens

All in `tokens/*.css`, imported by `styles.css`. Two theme scopes: default (dark, `--warm-black` bg) and `[data-theme="light"]` (warm cream bg) — dark is the primary/default experience.

- **Color** (`tokens/colors.css`): `--primary` = amber-500/600, `--secondary` = emerald-500/600 (reserved exclusively for gem/verified/success signals — never decorative), `--bg`/`--surface`/`--surface-raised`/`--surface-subtle` tonal steps, `--on-*` text-on-color pairs, `--outline`, `--success`/`--warning`/`--error`.
- **Type**: Manrope (display/headings) + Inter (body/UI); 9-step scale in `tokens/typography.css` (font, size, weight, line-height per variant).
- **Spacing** (`tokens/spacing.css`): 4px base scale, xs(4)→4xl(48). Screen padding always `lg`(16px); card padding always `md`(12px).
- **Radius** (`tokens/radius.css`): 6 named steps, xs(4)→full(9999) — never a custom value.
- **Shadow** (`tokens/shadow.css`): reserved for floating elements only (bottom sheets, FABs, tab bar) — elevation is otherwise conveyed via tonal surface steps, not shadow.
- **Motion** (`tokens/motion.css`): fast/normal/slow = 150/250/400ms, linear/eased only — springs and bounce overshoots are explicitly forbidden.

## Screens / Views

All under `ui_kits/mobile-app/`, wired together in `index.html` (the prototype's App shell / router stand-in).

1. **Auth** (`Auth.jsx`) — `app/(auth)/login.tsx`-equivalent. Email/password AppInputs, primary Continue, ghost "Skip for now". Both route to Onboarding.
2. **Onboarding** (`Onboarding.jsx`) — `app/(auth)/onboarding.tsx`. Shown once, right after auth, before Explore. Headline + subtext, `ThemePicker` grid (10 themes: Beach, Museum, Temple/Spiritual, Street food, Nightlife, Shopping, History, Nature & Parks, Photography, Hidden gems), non-blocking nudge copy when zero selected, primary "Continue"/"Continue anyway", ghost "Skip for now" — both exits route into Explore, skip passes empty preferences.
3. **Explore** (`Explore.jsx`) — `app/(tabs)/index.tsx` (tab 1/4). Map-dominant (map is a placeholder here — use `react-native-maps` in RN), floating pill header ("Near you · Mumbai" + profile avatar → Profile stack), floating search bar (→ Search route), horizontal filter-chip row, draggable bottom sheet (peeks ~38%, expands ~70%) with grouped `PlaceCard` "featured" rows ("Best right now", "Hidden gems"), recenter FAB that repositions above the sheet.
4. **Search** (`Search.jsx`) — hidden route (like Place Detail, not a tab). Sticky search input + filter chips, list of `PlaceCard` "list" results.
5. **Place Detail** (`PlaceDetail.jsx`) — hidden route, reachable from any place card. Hero image block, back button, name/category/distance/rating, gem/verified badges, description, theme-match `ScoreBar`s, `TransportCard` options, primary "Save place".
6. **Saved** (`Saved.jsx`) — `app/(tabs)/saved.tsx` (tab 2/4). Header with "Select" mode toggle, theme filter-chip row, `PlaceCard` "list" rows each with a heart-unsave overlay; multi-select mode swaps the heart for a checkbox overlay, adds a "N selected"/"Select all" row and a sticky bottom bar ("Remove selected" / "Add to itinerary" → seeds Itinerary create/generate flow). Empty state with CTA back to Explore.
7. **Itinerary flow** (`ItineraryFlow.jsx`) — `app/(tabs)/itinerary.tsx` (tab 3/4) — one unified route/component with internal sub-states, not 4 separate screens, so state survives navigation between them:
   - **List** — "Generate with AI" / "Create manually" actions, saved itinerary cards, empty state.
   - **Generate (AI)** — intake form (days, area, pace, themes) → loading state → refine chat (stop list with remove, freeform "tweak" input, applied-tweak log) → Save.
   - **Create (manual)** — title/date/pace fields, add-stop picker (reuses Search-style place picker), stop list, Save.
   - **Detail** — editable title/date, stop list with inline `TransportCard` between stops, add-stop, Start trip, Delete (confirm).
8. **AR tab** (tab 4/4) — placeholder only, not designed in this pass ("coming soon").
9. **Profile flow** (`Profile.jsx`) — hidden stack route (`app/(tabs)/profile/`), reached **only** via the avatar in Explore's header, not a tab — needs its own back button/back-nav (returns to Explore), and the tab bar should be hidden while inside it. One `ProfileFlow` component with 4 internal screens:
   - **Home** (`profile/index.tsx`) — back arrow, avatar/name/edit, reputation summary card (score badge + "N reviews · N theme votes · N suggested edits"), nav rows to the 3 screens below, visually-separated "Log out".
   - **Preferences** (`profile/preferences.tsx`) — reuses `ThemePicker` (same component as Onboarding), explanatory line, sticky "Save preferences".
   - **Contributions** (`profile/contributions.tsx`) — segmented tabs (Reviews / Theme votes / Suggested edits), each a list of cards, each with its own empty state. Suggested edits show a pending/accepted/rejected status label (color-coded via `--warning`/`--success`/`--error`).
   - **Settings** (`profile/settings.tsx`) — grouped list pattern: Appearance (light/dark/system), Notifications (switches), Account (email, change password, delete account), About (version, terms, privacy).

## Navigation summary

- 4 bottom tabs: **Explore, Saved, Itinerary, AR**. Profile is intentionally NOT a tab.
- Profile and Search and Place Detail are hidden/stack routes layered over the tabs, each need their own back affordance.
- Auth → Onboarding is a one-time forced sequence before the tabs are ever reached; not reachable again afterward (Preferences is the permanent edit entry point for the same picker UI).

## Suitable Expo Go primitives (recommended, discussed with user)

Use these instead of recreating from raw `View`/`div`:

- `ScrollView` / `FlatList` / `SectionList` for all scrolling lists and rows — gives native inertial scroll and hides scrollbars by default (no `showsVerticalScrollIndicator`/`showsHorizontalScrollIndicator` needed for horizontal chip/card rows).
- `Switch` (react-native) — replaces the custom pill toggle in Settings.
- `Pressable` — replaces the manual mouse-down/up press-scale pattern on AppButton/AppCard/AppChip.
- `SafeAreaView`/`useSafeAreaInsets` (expo-safe-area-context) — replaces manual header top-padding guesses.
- `expo-router`'s `Tabs` and `Stack` — replaces the hand-rolled tab bar + route-string switching in `index.html`.
- `@gorhom/bottom-sheet` — replaces Explore's custom draggable bottom sheet.
- `expo-image` — replaces gray placeholder image blocks with real cached image loading (spec calls for blurhash placeholders).
- `expo-blur`'s `BlurView` — good fit for the floating header/search bar over the map.
- `react-native-maps` — for the real map under Explore's pin dots.

## Assets

No real photography, icon set, or logo was supplied. Image blocks are gray placeholders (swap in `expo-image`). `AppBadge` icons are temporary unicode glyphs; the design spec calls for Lucide icons (outline, ~1.5px stroke) as the nearest generic substitute pending real assets.

## Files

- `styles.css`, `tokens/*.css` — global design tokens (import closure)
- `readme.md` — full design-system readme (voice/content rules, visual foundations, caveats)
- `components/<group>/<Name>.jsx` + `.d.ts` + `.prompt.md` — every primitive/composed component, source + prop contract + usage notes
- `ui_kits/mobile-app/*.jsx` — every screen listed above
- `ui_kits/mobile-app/index.html` — the prototype's app shell (auth/onboarding gate → tab switching → route/modal layering) — read this to understand exactly how screens connect; recreate its logic with expo-router
