# ThemePicker

Reusable wrapping grid of theme/interest chips with multi-select toggle state.
Used on Onboarding (first-run interest seeding) and Profile → Preferences (editing later). Not exclusive — caller owns the selected array.

```jsx
<ThemePicker
  themes={['Beach', 'Museum', 'Nature']}
  selected={selected}
  onToggle={(t) => toggle(t)}
/>
```

Built from `AppChip` (`mode="filter"`) — no new visual language, just layout + multi-select wiring.
