## 2024-05-18 - [Replace ScrollView + Left/Right Col with MasonryFlashList]
**Learning:** [Replacing manually split columns inside a `<ScrollView>` with `@shopify/flash-list`'s `<MasonryFlashList>` component is significantly more performant due to automated view recycling and efficient memory management compared to rendering everything inside two parallel static columns.]
**Action:** [Next time you encounter a `ScrollView` containing parallel mapped views to create a masonry layout, consider converting it directly into `<MasonryFlashList>`.]

## 2026-04-20 - [Hoist String Operations and Memoize Filter Array]
**Learning:** [Extracting string operations (e.g. `toLowerCase()`) outside of a `.filter()` array callback and wrapping the result in `useMemo` prevents redundant object allocation and array recalculation on every render frame.]
**Action:** [Next time you filter arrays based on a reactive string state, use `useMemo` and hoist standard string modifications above the iteration loop.]
