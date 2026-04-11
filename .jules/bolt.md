## 2024-05-18 - [Replace ScrollView + Left/Right Col with MasonryFlashList]
**Learning:** [Replacing manually split columns inside a `<ScrollView>` with `@shopify/flash-list`'s `<MasonryFlashList>` component is significantly more performant due to automated view recycling and efficient memory management compared to rendering everything inside two parallel static columns.]
**Action:** [Next time you encounter a `ScrollView` containing parallel mapped views to create a masonry layout, consider converting it directly into `<MasonryFlashList>`.]
## 2024-05-24 - React Native Filter Memoization
**Learning:** Running `array.filter` with invariant string transformations (`.toLowerCase()`, `.trim()`) on every render can cause performance degradation in large lists (e.g., in `frontend/app/(tabs)/explore.tsx`).
**Action:** Always wrap expensive list-filtering operations that depend on reactive states inside a `useMemo` hook and extract constant string operations outside of the inner filter loop to avoid redundant allocations on every mapped item.
