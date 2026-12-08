Loading placeholder with a 1s left-to-right shimmer sweep. Used instead of full-screen spinners everywhere.

```jsx
<SkeletonBox width={120} height={120} />
<SkeletonBox><PlaceCard.Layout /></SkeletonBox>
```

Pass `width`/`height` for a plain block, or `children` to shimmer-mask real layout while data loads. Requires the `ds-shimmer` keyframes (declared once in styles.css closure).
