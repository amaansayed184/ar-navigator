# Code Quality & Implementation Instructions

These rules are non-negotiable and apply to every file in the project.
Read this before writing any code. Violations must be fixed before moving to the next phase.

---

## 1. Single Source of Truth for Styling

### The Master Rule

**Every visual value must come from `constants/theme.ts`.** No exceptions.

### What is forbidden:

```tsx
// ❌ Hardcoded hex
style={{ color: '#60a5fa' }}
className="text-[#60a5fa]"

// ❌ Hardcoded numbers for spacing
style={{ padding: 16, marginTop: 24 }}

// ❌ Hardcoded font size
style={{ fontSize: 14 }}

// ❌ Hardcoded border radius
style={{ borderRadius: 12 }}

// ❌ Magic string animation durations
withTiming(1, { duration: 300 })
```

### What is required:

```tsx
// ✅ Token reference
import { theme } from '@/constants/theme';
style={{ color: theme.colors.dark.primary }}

// ✅ NativeWind token class
className="text-primary bg-surface"

// ✅ Named spacing
style={{ padding: theme.spacing.md }}

// ✅ Named animation duration
withTiming(1, { duration: theme.animation.normal })
```

---

## 2. TypeScript Standards

- **Strict mode is ON.** Zero `any` types. Zero `ts-ignore` comments.
- All component props must have explicit interfaces — no inline prop types in function signatures.
- All API response types must come from `types/api.ts` — no local type declarations for API shapes.
- Use `unknown` instead of `any` when a type is genuinely unknown, then narrow it.
- All async functions must have explicit return types.

```tsx
// ❌
const fetchData = async (id) => { ... }

// ✅
async function fetchPlace(id: string): Promise<Place> { ... }
```

---

## 3. Component Architecture Rules

### File structure for every component:

```
1. Imports (React first, then RN, then third-party, then internal — sorted)
2. Interface definitions
3. Component function
4. Styles (StyleSheet or NativeWind classes — NOT both mixed in same component)
5. Export
```

### Component rules:

- Components only do one thing. If a component has more than ~150 lines, it is doing too much.
- No business logic in components. Data fetching goes in hooks. Transformation goes in util functions.
- No raw `Pressable` in screens — always use `AppButton` or `AppCard` from primitives.
- No raw `Text` in any screen or composed component — always use `AppText`.
- All `Image` components must use `expo-image` — never RN's `<Image>`.
- Every pressable element must have a press animation (Reanimated scale or opacity).

### Prop naming conventions:

- Event handlers: `onPress`, `onSelect`, `onDismiss` (always `on` prefix)
- Boolean flags: `isLoading`, `isError`, `isActive`, `hasError` (always `is/has` prefix)
- Content: `label`, `title`, `description` (descriptive nouns)

---

## 4. Error Handling

### API calls:

Every `useQuery` and `useMutation` must handle error states.

```tsx
// ✅ Required pattern for screens
const { data, isLoading, isError, error } = usePlace(id);

if (isLoading) return <PlaceDetailSkeleton />;
if (isError) return <ErrorState title="Couldn't load place" message={error.message} />;
```

### Never:

```tsx
// ❌ Silent swallow
try { ... } catch { }

// ❌ Raw error to user
Alert.alert(error.message)

// ❌ No loading / error state
const { data } = usePlace(id);
return <View>{data.name}</View>  // crashes if data is undefined
```

### Error display rules:

- Auth errors → inline under the form field
- Network errors → `ErrorState` component inline in the screen, NOT a modal
- Mutation errors (save, review) → short toast via `burnt` library
- Never show raw API error messages to the user — always a human-readable string

---

## 5. Animation Rules

### Reanimated:

- All animations that respond to user touch MUST run on the UI thread (use `useAnimatedStyle` and `useSharedValue` — never `useNativeDriver: true` with the old Animated API).
- Spring configs must come from `theme.animation` — no one-off configs.
- Never animate inside a `useEffect` without cleaning up.

### Press animations (required on all pressable surfaces):

```tsx
// Required pattern for pressable components
const scale = useSharedValue(1);
const animatedStyle = useAnimatedStyle(() => ({
  transform: [{ scale: scale.value }],
}));

// In Pressable:
onPressIn={() => { scale.value = withSpring(0.96, theme.animation.spring) }}
onPressOut={() => { scale.value = withSpring(1, theme.animation.spring) }}
```

### Haptics (required on all buttons and cards):

```tsx
import * as Haptics from 'expo-haptics';

// On primary actions: ImpactMedium
// On secondary actions / card press: ImpactLight
// On destructive actions: NotificationWarning
// On success: NotificationSuccess
```

---

## 6. Navigation Rules

- All navigation calls must use `expo-router` typed routes — no string path hacks.
- Never use `useNavigation()` from `@react-navigation/native` directly — use `useRouter()` from `expo-router`.
- Screen names must match file names exactly — no aliasing.
- Always use `router.push()` for forward navigation, `router.back()` for back.
- Never use `router.replace()` except in auth redirects and onboarding completion.

```tsx
// ✅ Correct
import { useRouter } from 'expo-router';
const router = useRouter();
router.push(`/place/${id}`);

// ❌ Wrong
navigation.navigate('PlaceDetail', { id });
```

---

## 7. Data Fetching Rules

### TanStack Query patterns:

- `queryKey` must be a descriptive array: `['place', id]`, `['recommendations', 'personalized', params]`
- `staleTime` must be set explicitly on every query — no accidental refetching:
  - User data: `5 * 60 * 1000` (5 minutes)
  - Place data: `10 * 60 * 1000` (10 minutes)
  - Recommendations: `2 * 60 * 1000` (2 minutes — personalized data)
  - Meta (themes, categories): `Infinity` (never stale)
- Mutations must have `onError` that calls `queryClient.setQueryData` rollback for optimistic updates.
- Never call API functions directly in components — always via hooks.

---

## 8. File & Folder Structure

```
mobile-app/
├── app/                    Expo Router routes only — no business logic
│   ├── (auth)/
│   ├── (tabs)/
│   └── _layout.tsx
├── components/
│   ├── primitives/         Atoms — AppText, AppButton, etc.
│   └── composed/           Molecules — PlaceCard, FiltersSheet, etc.
├── constants/
│   └── theme.ts            MASTER TOKEN FILE — single source of truth
├── context/                React contexts (ThemeContext)
├── docs/                   Project documentation
├── hooks/                  TanStack Query hooks
├── lib/                    Third-party client setup (supabase.ts)
├── screens/                Screen components (imported by app/ routes)
│   ├── home/
│   ├── place/
│   ├── search/
│   ├── saved/
│   ├── itinerary/
│   └── profile/
├── services/               Raw API functions (called by hooks only)
├── store/                  Zustand stores
├── types/                  TypeScript types
│   └── api.ts              All API types — single source of truth
└── utils/                  Pure utility functions
```

### Import path rules:

- Always use `@/` path alias — never relative `../../` paths.
- Import order: React → React Native → third-party → internal (enforced by ESLint).

---

## 9. Naming Conventions

| Thing            | Convention                           | Example                         |
| ---------------- | ------------------------------------ | ------------------------------- |
| Components       | PascalCase                           | `PlaceCard`, `AppButton`        |
| Hooks            | camelCase with `use` prefix          | `usePlaceThemes`                |
| Services         | camelCase functions in file          | `getPlace`, `savePlace`         |
| Types/Interfaces | PascalCase                           | `Place`, `RecommendationResult` |
| Constants        | SCREAMING_SNAKE or camelCase object  | `theme.spacing.md`              |
| Files            | camelCase for non-components         | `usePlaces.ts`, `auth.ts`       |
| Route files      | kebab-case or Expo Router convention | `[id].tsx`, `_layout.tsx`       |

---

## 10. What To Do Before Starting Any Phase

1. Read `memory.md` — confirm what is already done.
2. Read the phase entry in `phases.md` — understand the deliverable.
3. Read this file — confirm you know the rules.
4. Check `types/api.ts` is up to date before touching any data-fetching code.
5. Do **not** start, restart, or stop the mobile app server or backend server. The user runs both in the background.
6. When done with a phase, update `memory.md`.
7. Before starting any phase, give the user any commands they need to run manually, including package installs, app/backend restarts, migrations, or cache resets.
8. **Always run `npm run code:fix` after making any code changes before finalizing the phase.**
9. Treat phases marked complete in `memory.md` as done. Split each phase into many steps then implement it one step at a time. Do not implement multiple steps in a single response unless the user explicitly asks.

## 11. Local Runtime Ownership

- The user owns local runtime processes. Never run `npm run start`, `expo start`, backend dev servers, database servers, or restart commands unless the user explicitly asks in that turn.
- If a dependency must be installed, edit code as needed and provide the exact install command for the user to run manually.
- If a change requires restarting Metro, Expo, the backend, or clearing cache, state the exact command and why it is needed instead of running it.
- Verification commands that do not start long-running app/backend processes are allowed, such as `npm run code:fix`, `npm run lint`, and `npx tsc --noEmit`.
