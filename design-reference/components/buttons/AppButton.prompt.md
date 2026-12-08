Tappable action button with a fast (150ms, no spring) press-scale to 0.96 — no bounce, no haptics.

```jsx
<AppButton variant="primary" size="md" onClick={save}>Save place</AppButton>
<AppButton variant="ghost" size="sm">Skip</AppButton>
```

Variants: `primary` (amber filled), `secondary` (surface + outline), `ghost` (text only, primary color). Sizes map to spacing tokens.
