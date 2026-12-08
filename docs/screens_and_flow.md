# Screens, Routes & User Flow (v2)

_Consolidates the redesign decisions so far: map-first discovery as the primary journey, with planning, saving, and contribution as secondary journeys. AR is intentionally out of scope for this pass._

## 1. What's changing structurally

- `(tabs)/home` is replaced by `(tabs)/index` — the map-based Explore screen.
- `(tabs)/search` stays a dedicated screen, but becomes a **hidden tab-stack route** (like `place/[id]`) rather than its own tab — reached by tapping the search bar/icon on Explore, not from the tab bar.
- `(tabs)/profile` is **removed from the tab bar** entirely and becomes a hidden tab-stack route, reached via an avatar icon in the Explore header (top-right). Rationale: Profile is a low-frequency destination (opened once during setup, rarely after), while the bottom tab bar needs to reserve its 4th slot for the upcoming AR feature without exceeding 4 tabs total.
- Tab bar is **4 tabs**: Explore, Saved, Itinerary, AR (placeholder for now).
- New: an onboarding/preferences step after first signup, so `user_preferences` isn't empty on a user's first Explore session (fixes cold-start personalization).
- New: two contribution surfaces that have backend support but no UI today — theme voting and metadata suggestions — plus a home for reviews/reputation on Profile.
- New: a manual itinerary-creation path alongside AI generation, so the Itinerary tab supports full CRUD either way.

## 2. Route tree

```
app/
  index.tsx                        root redirect (unchanged)
  (auth)/
    login.tsx                      unchanged
    register.tsx                   unchanged
    onboarding.tsx                 [NEW] first-run: pick themes/interests → seeds user_preferences
  (tabs)/
    _layout.tsx                    4 tabs: Explore, Saved, Itinerary, AR (placeholder)
    index.tsx                      [RENAMED from home] Explore — map + bottom-sheet nearby list
    search.tsx                     [KEPT, hidden tab-stack route — href: null, like place/[id]]
                                    dedicated search: text query + filters + results list
    saved.tsx                      unchanged route, gains multi-select → build itinerary
    ar.tsx                         [PLACEHOLDER, 4th tab] — out of scope for this pass
    itinerary/
      _layout.tsx                  unchanged
      index.tsx                    itinerary list — entry points for both create paths below
      [id].tsx                     itinerary detail — stops + schedule, edit metadata, delete
      generate.tsx                 unchanged — AI generation/refine flow
      create.tsx                   [NEW] manual creation — title/date/pace, then add stops
    profile/
      _layout.tsx                  [CHANGED] hidden tab-stack route — href: null, like place/[id]
                                    reached via avatar icon in Explore header, not the tab bar
      index.tsx                    profile home — stats, reputation summary
      preferences.tsx              theme/interest preferences
      contributions.tsx            [NEW] your reviews, theme votes, suggested edits
      settings.tsx                 theme toggle, account, notifications
    place/
      [id].tsx                     unchanged route — now the shared hub for save, itinerary-add,
                                    reviews, theme voting, and suggest-edit actions
```

## 3. Screens

| Route                          | Screen              | Reached from                                                | Primary actions                                                                                                         |
| ------------------------------ | ------------------- | ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `(auth)/onboarding`            | Pick starter themes | After first register                                        | Select themes → `useUpdatePreferences` → Explore                                                                        |
| `(tabs)/index`                 | Explore (map)       | Tab bar, app launch                                         | Pan/zoom map, tap search bar → Search, tap avatar → Profile, tap pin → Place Detail                                     |
| `(tabs)/search`                | Search              | Explore search bar/icon                                     | Text query, filters, results list → tap result → Place Detail                                                           |
| `(tabs)/place/[id]`            | Place Detail        | Explore pin/card, Search result, Saved card, Itinerary stop | Save, Add to itinerary, Navigate, Review, Vote theme, Suggest edit                                                      |
| `(tabs)/saved`                 | Saved places        | Tab bar                                                     | Filter by theme, multi-select → generate itinerary                                                                      |
| `(tabs)/itinerary/index`       | Itinerary list      | Tab bar                                                     | Open itinerary, "Generate with AI", "Create manually", delete                                                           |
| `(tabs)/itinerary/[id]`        | Itinerary detail    | Itinerary list, "Add to itinerary" flow                     | Edit title/date/pace, reorder/add/remove stops, view transport between stops, tap stop → Place Detail, delete itinerary |
| `(tabs)/itinerary/generate`    | AI generate/refine  | Itinerary list, Place Detail, Saved bulk-select             | Conversational refine → produces/updates an itinerary                                                                   |
| `(tabs)/itinerary/create`      | Manual create       | Itinerary list                                              | Set title/date/pace → add stops via Search/Explore picker → save → Itinerary Detail                                     |
| `(tabs)/ar`                    | AR (placeholder)    | Tab bar                                                     | Out of scope for this pass                                                                                              |
| `(tabs)/profile/index`         | Profile home        | Avatar icon on Explore header                               | View reputation summary, navigate to subpages                                                                           |
| `(tabs)/profile/preferences`   | Preferences         | Profile home                                                | Edit theme affinities                                                                                                   |
| `(tabs)/profile/contributions` | Contributions       | Profile home                                                | View your reviews, theme votes, suggested edits                                                                         |
| `(tabs)/profile/settings`      | Settings            | Profile home                                                | Theme toggle, account, logout                                                                                           |

## 4. Sheets (modal, not routes)

| Sheet                    | Triggered from                               | Status                          |
| ------------------------ | -------------------------------------------- | ------------------------------- |
| `FiltersSheet`           | Search screen (narrow results)               | Exists                          |
| `ReviewSheet`            | Place Detail → Reviews tab                   | Exists                          |
| `TransportStrategySheet` | Place Detail → Transport tab, Itinerary stop | Exists                          |
| `PreferencesSheet`       | Onboarding, Profile                          | Exists                          |
| `ThemeVoteSheet`         | Place Detail → theme chip tap                | **NEW** — no hook/component yet |
| `SuggestEditSheet`       | Place Detail → "Suggest an edit"             | **NEW** — no hook/component yet |

## 5. Core flow connections

```
Login/Register → Onboarding (first time only) → Explore

Explore
 ├─ tap pin/card ────────────→ Place Detail
 ├─ tap search bar/icon ─────→ Search
 ├─ tap avatar icon ─────────→ Profile
 └─ tab bar ─────────────────→ Saved / Itinerary / AR

Search
 ├─ filter icon ──────────────→ FiltersSheet (stays on Search)
 ├─ tap result ────────────────→ Place Detail
 └─ back ──────────────────────→ Explore

Place Detail
 ├─ Save ─────────────────────→ (stays, optimistic toggle)
 ├─ Add to itinerary ─────────→ Itinerary picker → Itinerary Detail / Generate / Create
 ├─ Navigate ──────────────────→ TransportStrategySheet
 ├─ Reviews tab → write ───────→ ReviewSheet
 ├─ Theme chip tap ────────────→ ThemeVoteSheet
 ├─ Suggest edit ──────────────→ SuggestEditSheet
 └─ back ──────────────────────→ Explore or Search (whichever it was opened from, preserving state)

Saved
 ├─ tap card ──────────────────→ Place Detail
 └─ multi-select → build plan ─→ Itinerary Generate or Create (pre-seeded)

Itinerary
 ├─ list → tap existing ────────→ Itinerary Detail
 ├─ list → "Generate with AI" ──→ Generate → Itinerary Detail
 ├─ list → "Create manually" ───→ Create → add stops (Search/Explore picker) → Itinerary Detail
 ├─ detail → tap stop ──────────→ Place Detail
 ├─ detail → edit title/date/pace → (stays, inline or edit sheet)
 └─ detail → delete ────────────→ confirm → back to list

Profile
 ├─ Preferences
 ├─ Contributions (reviews, votes, suggestions, reputation)
 ├─ Settings → logout ──────────→ Login
```

## 6. Open decisions before wireframing further

1. **Preferences as a full screen vs. sheet** — recommend full screen since it has many fields; sheets fit quick, single-purpose actions.
2. **Theme vote / suggest-edit hooks** — need `useVoteTheme` and `useSuggestMetadata` added to `useCommunity.ts`/`useMeta.ts` before those sheets can be built.
3. **Map viewport-bounds query** — flagged earlier: `findNearby` needs to accept a bounding box, not just a fixed radius, for the map to feel right while panning.
4. **`useUpdateItinerary` hook** — `useItineraries.ts` currently has create/delete/add-place/remove-place but nothing to rename an itinerary or edit its date/pace after creation. Needed for full CRUD on the detail screen.
5. **Manual-create place picker** — decide whether `itinerary/create` reuses the Search screen (search → tap → adds to the in-progress itinerary) or the Explore map with a "select mode," so it isn't a third, separate picker UI.
