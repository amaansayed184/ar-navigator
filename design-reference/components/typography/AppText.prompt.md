The only component allowed to render text; picks size/weight/line-height from the type scale via `variant`.

```jsx
<AppText variant="titleLG" color="onSurface">Bandra Fort</AppText>
<AppText variant="bodyMD" color="onSurfaceMuted">A 17th-century Portuguese watchtower</AppText>
```

Variants: `display`, `titleLG/MD/SM`, `bodyLG/MD/SM`, `labelMD/SM` (Manrope for display/title, Inter for body/label). Colors map to semantic on-* tokens — never pass a raw hex.
