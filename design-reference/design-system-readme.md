_Design system for **Urban Explorer** — a personalized-tourism mobile app for discovering places in Mumbai via an AI recommendation engine._

**Source:** `uploads/DESIGN.md` — the app's internal design spec (referred to there as `constants/theme.ts`, which was not provided; all tokens below are transcribed directly from that markdown spec). No codebase, Figma file, logo, or icon set was attached — see Caveats.

## Product context

Urban Explorer is a curated discovery platform, not a map tool or generic travel-guide clone. Its differentiator is a backend recommendation engine that scores places against a user's interests (themes, distance, price, hidden-gem status) — the UI's job is to surface that intelligence visibly (score bars, match %, "Hidden Gem"/"Verified" signals) rather than hide it behind a map pin. Dark mode is the primary, default experience; light mode is a warm-toned counterpart, not a simple inversion.

## Content fundamentals

- **Voice:** confident, editorial, product-forward — not chatty or apologetic. Copy states what something _is_ ("A 17th-century Portuguese watchtower with sea views") rather than instructing the user.
- **Casing:** sentence case throughout; no ALL CAPS labels, no title-case button text.
- **Person:** implicit second-person ("Save place", "Continue") — commands, not "you can now...".
- **Density over decoration:** metadata (distance, category, rating, price) is compact and stacked, never spelled out in full sentences.
- **No raw system/API errors** are ever shown to the user — errors are rewritten into plain, helpful copy.
- **Emoji:** not used anywhere in the UI.

## Visual foundations

- **Color:** amber-gold (`primary`) is the single brand accent — used for one visual role per screen only (CTAs, active tab, selected chip). Emerald (`secondary`) is reserved exclusively for hidden-gem/verified/success signals — never decorative. Warm-tinted neutrals throughout (warm dark slate, not cold black; warm cream, not stark white). Never more than two accents visible on one screen.
- **Type:** Manrope (display/headings) + Inter (body/UI) — a confident-editorial/clean-reading pairing. One `titleLG` per screen maximum; never more than 3 text sizes on one card.
- **Spacing:** strict 4px base scale (`xs` 4 → `4xl` 48). Screen padding is always `lg` (16px); card padding is always `md` (12px).
- **Radius:** one of six named tokens only (`xs` 4 → `full` 9999) — never a custom value.
- **Elevation:** depth comes from tonal surface steps (`background` → `surface` → `surfaceRaised`), not shadow. Shadow is reserved for floating elements only — bottom sheets, FABs, the custom tab bar.
- **Backgrounds:** flat color surfaces; no gradients, no glassmorphism, no textures/patterns. Full-bleed only for hero imagery on detail screens.
- **Animation:** fast linear/eased timing only (150/250/400ms) — **springs and bounce overshoots are explicitly forbidden**, as are haptics unless a user explicitly asks. Press feedback is a scale to 0.96. Skeleton shimmer (1s, left-to-right) replaces spinners everywhere.
- **Borders:** never used as a separator (tonal change instead); `outlined` cards/inputs use a 1px `outline`-token border only as an intentional non-filled variant.
- **Imagery:** the spec calls for `expo-image` with blurhash placeholders; no actual photography was supplied, so this kit uses labeled gray placeholder blocks — swap in real photography per the "design for no-image first, enhance with images" principle.

## Iconography

No icon set, icon font, or SVG sprite was supplied. `AppBadge` uses temporary unicode glyphs as stand-ins. The `iconography.card.html` foundation card and the mobile UI kit substitute **Lucide** icons (outline, ~1.5px stroke) via CDN as the closest generic match — flagged here as a substitution pending real assets.

## Components

Grouped by directory under `components/`:

- **Typography** — `AppText` (the only component allowed to render text; all 9 type-scale variants)
- **Buttons** — `AppButton` (primary / secondary / ghost)
- **Cards** — `AppCard` (default / flat / outlined universal container)
- **Chips & Badges** — `AppChip` (filter / tag / score), `AppBadge` (gem / verified / family / accessible)
- **Inputs** — `AppInput` (surface-fill, focus glow)
- **Feedback** — `SkeletonBox` (shimmer loading placeholder)
- **Composed** — `PlaceCard` (list/featured recommendation card), `TransportCard`, `ScoreBar` (animated match %), `RatingRow` (single-line `★ 4.2 (134)`), `ThemePicker` (reusable multi-select theme-chip grid — used on Onboarding and Profile → Preferences)

All 11 components from DESIGN.md §8 are built, plus `ThemePicker` — added while composing the Onboarding screen, not part of the original spec.

## UI kit

`ui_kits/mobile-app/` — interactive click-through: Auth → Discover (categories, For You / Hidden Gems / Nearby) → Place Detail (theme-match score bars, transport options) → Search, plus a custom tab bar. Composed entirely from the components above.

## Index

- `styles.css`, `tokens/*.css` — global tokens (import closure)
- `guidelines/*.card.html` — foundation specimens (Colors, Type, Spacing, Brand)
- `components/<group>/` — primitives + composed components (`.jsx` + `.d.ts` + `.prompt.md` + card)
- `ui_kits/mobile-app/` — interactive app recreation
- `SKILL.md` — portable skill definition for Claude Code

## Caveats — please help iterate

- **No codebase, Figma, logo, or icon assets were attached.** Everything here is built from `uploads/DESIGN.md` alone — if you have the actual React Native codebase, an icon set, or brand marks, attach them and I'll reconcile exact values and swap in real assets.
- Icons are a Lucide CDN substitution, not the app's real icon system.
- Color palette is transcribed verbatim from the spec — you asked for it not to be required to match; let me know if you'd like a different direction.
- No product screenshots or photography were provided; all imagery is placeholder.
