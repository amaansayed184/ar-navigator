# Design System — Tourism Discovery App

> **Single source of truth for all visual decisions.**
> All values defined here are implemented in `constants/theme.ts`.
> No design decision lives anywhere else.

---

## 1. Design Philosophy

This app is a smart, curated discovery platform for tourists in Mumbai. The design must feel like a premium editorial product — not a map tool, not a generic travel app clone.

### Core Principles

- **Token-first:** Every color, size, spacing, and animation value is a named token from `constants/theme.ts`. No hardcoded values anywhere in the codebase.
- **Content-led:** The UI must work — and look good — even with no images. Typography, spacing, and information hierarchy carry the design.
- **Signal-driven:** Users make decisions. Show rating, distance, price, category, and theme match at a glance. Surface the backend's intelligence visibly.
- **Tactile:** Every interactive element must feel physical — press scale, haptic feedback, spring animations. The interface should feel alive.
- **Dark-first:** Dark mode is the default experience. Light mode is a clean counterpart, not an inversion.

### What This App Is Not

- Not a map app (map is a tool, not the identity)
- Not image-dependent (designed to work with text-only cards)
- Not a generic tourist guide (the AI recommendation engine is the differentiator)

---

## 2. Color System

### Design Direction

The previous blue palette felt cold and generic. The new palette uses **amber-gold as the primary accent** — warm, premium, and memorable. It evokes exploration, sunlight, and discovery without being garish.

**Secondary accent: Emerald green** — reserved exclusively for hidden gems, verified status, and success states.

### Dark Theme

```
background:      #0d0f12   — very dark warm slate (not cold black)
surface:         #141720   — primary card/panel surface
surfaceRaised:   #1c2030   — elevated card surface
surfaceSubtle:   #171b26   — quiet grouped section background

primary:         #f59e0b   — amber gold (main accent)
primaryStrong:   #d97706   — deeper amber for pressed states
secondary:       #10b981   — emerald (hidden gems, verified, success)
secondaryStrong: #059669   — deeper emerald

onBackground:    #f1f5f9   — primary text on background
onSurface:       #e2e8f0   — primary text on surfaces
onSurfaceMuted:  #64748b   — secondary / metadata text
onPrimary:       #0d0f12   — text on amber button

outline:         #252d3d   — subtle separator / border

success:         #10b981   — same as secondary
warning:         #f59e0b   — same as primary
error:           #ef4444   — red
```

### Light Theme

```
background:      #faf8f4   — warm cream paper (not harsh white)
surface:         #ffffff   — pure white card surface
surfaceRaised:   #f3f0eb   — warm off-white for elevated surfaces
surfaceSubtle:   #f7f5f0   — quiet grouped sections

primary:         #d97706   — deeper amber (readable on white)
primaryStrong:   #b45309   — pressed state
secondary:       #059669   — deeper emerald
secondaryStrong: #047857

onBackground:    #1a1a2e   — near-black on warm background
onSurface:       #1e293b   — text on white cards
onSurfaceMuted:  #64748b   — secondary text (same as dark)
onPrimary:       #ffffff   — text on amber button

outline:         #e2ddd6   — warm-tinted separator

success:         #059669
warning:         #d97706
error:           #dc2626
```

### Color Usage Rules

| Token            | Use for                                                 |
| ---------------- | ------------------------------------------------------- |
| `primary`        | CTAs, active tabs, selected chips, key highlights, FABs |
| `secondary`      | Hidden gem badges, verified indicators, success toasts  |
| `surface`        | Cards, panels, sheet backgrounds                        |
| `surfaceRaised`  | Elevated cards, selected cards, modals                  |
| `onSurfaceMuted` | Category labels, metadata, helper text, distances       |
| `outline`        | Subtle separators only — never as a decorative element  |
| `error`          | Form errors, destructive action confirmations only      |

**Never use `error` or `success` as brand colors.**
**Never use `primary` for more than one visual role per screen.**

---

## 3. Typography System

### Typeface Pairing

- **Display & Headings:** `Manrope` — confident, modern, slightly editorial
- **Body & UI:** `Inter` — clean, highly readable at small sizes

Both loaded via `expo-google-fonts`.

### Type Scale (all tokens in `theme.typography`)

| Token     | Size | Weight | Line Height | Use                               |
| --------- | ---- | ------ | ----------- | --------------------------------- |
| `display` | 40px | 700    | 1.1         | Hero text, splash screens         |
| `titleLG` | 28px | 700    | 1.2         | Screen headings, place names      |
| `titleMD` | 22px | 600    | 1.3         | Section titles, card titles       |
| `titleSM` | 18px | 600    | 1.4         | Subsection titles, sheet headers  |
| `bodyLG`  | 16px | 400    | 1.6         | Primary body copy, descriptions   |
| `bodyMD`  | 14px | 400    | 1.5         | Standard UI copy, list items      |
| `bodySM`  | 13px | 400    | 1.5         | Secondary information             |
| `labelMD` | 12px | 500    | 1.4         | Chips, tags, active filter labels |
| `labelSM` | 11px | 500    | 1.4         | Metadata, tertiary info, captions |

### Typography Rules

- One `titleLG` per screen maximum — it defines the visual anchor
- Body text must never compete with a title — only one can be prominent
- Metadata (distance, rating, price) uses `labelSM` or `labelMD` — keep it compact
- Never use more than 3 distinct text sizes on a single card component

---

## 4. Spacing System

All spacing is a multiple of 4. Named tokens in `theme.spacing`:

| Token | Value | Use                                       |
| ----- | ----- | ----------------------------------------- |
| `xs`  | 4px   | Icon-to-label gaps, chip internal padding |
| `sm`  | 8px   | Between related elements (icon + text)    |
| `md`  | 12px  | Card internal padding, between chips      |
| `lg`  | 16px  | Screen horizontal padding, section gaps   |
| `xl`  | 20px  | Between sections                          |
| `2xl` | 24px  | Major section separation                  |
| `3xl` | 32px  | Screen-level breathing room               |
| `4xl` | 48px  | Hero areas, onboarding steps              |

### Layout Rules

- Horizontal screen padding: `lg` (16px) on all screens
- Card internal padding: `md` (12px) uniformly
- Gap between cards in a list: `md` (12px)
- Gap between sections: `2xl` (24px)

---

## 5. Shape / Radius System

Named tokens in `theme.radius`:

| Token  | Value  | Use                                |
| ------ | ------ | ---------------------------------- |
| `xs`   | 4px    | Small indicators, tiny badges      |
| `sm`   | 8px    | Input fields, small buttons        |
| `md`   | 12px   | Standard cards, buttons            |
| `lg`   | 16px   | Large cards, featured cards        |
| `xl`   | 24px   | Hero cards, bottom sheets          |
| `full` | 9999px | Chips, pills, avatar circles, FABs |

**All corners in the app use one of these tokens — no custom values.**

---

## 6. Elevation & Surface System

Depth is communicated through **tonal surface differences**, not shadows. Shadows are used sparingly and only for floating elements.

| Level    | Token              | Use                                    |
| -------- | ------------------ | -------------------------------------- |
| Base     | `background`       | Screen canvas                          |
| Level 1  | `surface`          | Cards, panels, sheet backgrounds       |
| Level 2  | `surfaceRaised`    | Active/selected cards, elevated modals |
| Floating | `surface` + shadow | Bottom sheets, FABs, custom tab bar    |

### Shadow Presets (from `theme.shadows`)

```
sm:  elevation 2, shadowOpacity 0.08, shadowRadius 4
md:  elevation 4, shadowOpacity 0.12, shadowRadius 8
lg:  elevation 8, shadowOpacity 0.16, shadowRadius 16
```

Shadows only on: bottom sheets, FABs, custom tab bar, image-overlay cards.

---

## 7. Animation System

All animation values live in `theme.animation`. No magic numbers in components.

### Duration Tokens

```
fast:   150ms   — micro-interactions (press state, icon toggle)
normal: 250ms   — standard UI transitions (chip select, tab change)
slow:   400ms   — screen entries, sheet appearance
```

### Spring Config Tokens

```
press:      { damping: 15, stiffness: 300 }  — scale on press (snappy)
entrance:   { damping: 20, stiffness: 200 }  — elements entering the screen
sheet:      { damping: 25, stiffness: 150 }  — bottom sheet open/close
```

### Required Interactions

Every pressable surface in the app must have:

1. **Scale animation:** `withTiming(0.96, { duration: 150 })` on `onPressIn`, back to `1` on `onPressOut`. **Always use fast animations, no spring-like look.**
2. **Haptics:** **Never use haptics unless explicitly requested.**

### Animation Guidelines

- **Use motion to confirm** actions and communicate state changes
- **Never animate just for decoration** — every animation must have a functional reason
- **Keep it short** — 250ms is usually enough. 400ms is the maximum for any non-screen-level animation
- **Skeleton shimmer:** horizontal gradient sweep using `expo-linear-gradient`, left-to-right, 1 second loop
- **List entry stagger:** cards animate in with 40ms delay between each item on initial load

### What to Avoid

- Parallax effects (performance cost, no user value)
- Bounce overshoots on tap feedback (feels toyish)
- Animating every single element on a screen simultaneously
- Slow fades that feel like lag (nothing below `opacity: 0.3` without a clear reason)

---

## 8. Component Design Rules

### Primitives (atoms)

These are the foundation. Every screen is composed of these.

**AppText:** Only component allowed to render text. All variants from `theme.typography`. No `style` prop for text styling — use `variant` and `color` props.

**AppButton:** Three variants — `primary` (amber filled), `secondary` (surface outlined), `ghost` (text only). All sizes from `theme.spacing`. Required: press scale + haptic.

**AppCard:** The universal container. Variants — `default` (raised surface), `flat` (same as background), `outlined` (border only). Required: press scale when `onPress` provided.

**AppChip:** Three modes — `filter` (toggle, active/inactive), `tag` (display-only, no press), `score` (tag with numeric badge). Required: press scale on `filter` mode.

**AppInput:** Single style family. Surface fill background, not underline style. Required: Reanimated border glow on focus.

**SkeletonBox:** Shimmer sweep animation. Accepts `width`, `height`, or `children` for layout matching.

**AppBadge:** Small pill with icon + label. Variants: `gem`, `verified`, `family`, `accessible`. Color from secondary accent.

### Composed (molecules)

Built entirely from primitives. No raw RN components except `View`, `ScrollView`, `Pressable`.

**PlaceCard:** Two layout variants — `list` (horizontal, default) and `featured` (tall, image-bleed for recommendation carousels). Always uses `expo-image` with blurhash placeholder.

**TransportCard:** Displays one transport strategy. Mode icon, time, cost, score badge. Tappable → Google Maps deep link.

**ScoreBar:** Animated progress bar for theme match %, recommendation scores. Animates from 0 on mount.

**RatingRow:** Single-line `★ 4.2 (134)` format — NOT 5 individual star icons.

---

## 9. Navigation Design

### Tab Bar

- Custom animated component — not the default Expo Tabs bar
- Active indicator: amber pill that slides with spring animation
- 4 tabs: Home, Search, Saved, Profile
- Haptic feedback on tab press
- Background matches screen background — no visible seam
- Floating style with `md` shadow

### Stack Screens

- Entry animation: `slide_from_right` with spring physics
- Full-screen swipe-back gesture enabled (`fullScreenGestureEnabled: true`)
- Header: custom or none — no default RN navigation headers

### Bottom Sheets

- Powered by `@gorhom/bottom-sheet`
- Snap points set per use case
- Backdrop: dark overlay, tap-to-dismiss
- Handle indicator: `onSurfaceMuted` color, 40px wide
- Background: `surface` token

---

## 10. Information Hierarchy on Cards

The order of information on a PlaceCard must match this priority:

1. **Place name** — largest, most prominent (`titleMD`)
2. **Category + Distance** — one line, muted, compact (`labelSM`)
3. **Rating** — `★ 4.2` format, single line (`bodySM`)
4. **Price indicator** — `₹` symbols from `price_level`
5. **Theme chips / badges** — Hidden Gem, Verified, top 2 themes
6. **Secondary action** — Save button (icon only, bottom-right of image)

**Never show all of these at once on a small card.** Prioritize 1-4, use 5-6 only in featured layouts or on detail screens.

---

## 11. Screen Design Rules

### Home / Discover

- Map fills full screen, bottom sheet overlays
- Category chips at the top as overlay (safe area aware)
- Bottom sheet at ~40% snap shows the list
- Recommendation sections: "For You" (horizontal featured cards) → "Hidden Gems" → "Nearby"

### Place Detail

- Hero image carousel full-bleed at top (no status bar overlay on image)
- All content in a `ScrollView` below the hero
- Transport section is a key UX moment — surface it prominently
- Theme chips with score bars are the visual signature of the AI engine

### Search / Explore

- Sticky search bar at top
- Filter chips row appears below when filters are active
- Results in `FlashList` for performance
- Empty state must be helpful, not just "no results"

### Auth Screens

- Minimal, focused layout
- No decorative elements — form clarity only
- Keyboard-aware scroll (keyboard does not cover inputs)

---

## 12. Do / Don't

### Do

- **Always use NativeWind classes (`className`) for styling.** Never use `StyleSheet.create` or inline `style={{}}` unless passing dynamic `react-native-reanimated` values. All theme tokens should be referenced via the Tailwind config.
- Use one accent color (`primary`) consistently and purposefully
- Make every component reusable and dumb (no business logic in components)
- Design for no-image scenarios first, then enhance with images
- Use motion to confirm actions and communicate state
- Show the backend's intelligence visibly (scores, match %, hidden gem signals)
- Keep information density high but scannable

### Don't

- Glassmorphism — not appropriate for this app's identity
- Gradient overlays on text over images — use a semi-opaque surface instead
- More than two accent colors visible on one screen simultaneously
- Full-screen spinners — always use skeleton screens
- Borders as separators — use surface tonal change instead
- Raw error messages from the API displayed to the user
- **Never use spring animations.** Always use fast `withTiming` instead.
- **Never use haptics** unless the user explicitly requests them.
