Small pill for filters, static tags, or a tag with a numeric score.

```jsx
<AppChip mode="filter" active={selected} onClick={toggle}>Nature</AppChip>
<AppChip mode="score" score="92%">Theme match</AppChip>
```

Modes: `filter` (toggleable, press-scales), `tag` (display-only), `score` (tag + numeric badge, e.g. match %).
