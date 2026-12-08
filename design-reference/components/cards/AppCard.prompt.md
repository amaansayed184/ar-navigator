Universal container — every card/panel/sheet in the app is an AppCard. Depth comes from tonal surface changes, not shadow.

```jsx
<AppCard variant="default" onPress={openDetail}>
  <AppText variant="titleMD">Sanjay Gandhi National Park</AppText>
</AppCard>
```

Variants: `default` (surfaceRaised), `flat` (matches background, for grouped sections), `outlined` (surface + border, no fill). Press-scales only when `onPress` is provided.
