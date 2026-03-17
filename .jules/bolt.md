
## 2024-03-17 - Unnecessary Re-renders in Explore Screen Grid
**Learning:** The `explore.tsx` component relies on mapping `OutfitCard` components inside large ScrollViews to display fashion options. Because `OutfitCard` receives mostly primitive props but was missing `React.memo`, any parent state changes (like scrolling or interacting with filter chips) would trigger re-renders across the entire grid.
**Action:** Wrapped `OutfitCard` in `React.memo()`. For subsequent performance issues involving large lists or grid items, check for missing memoization of the individual item components.
