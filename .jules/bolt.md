## 2024-05-18 - [Replace ScrollView + Left/Right Col with MasonryFlashList]
**Learning:** [Replacing manually split columns inside a `<ScrollView>` with `@shopify/flash-list`'s `<MasonryFlashList>` component is significantly more performant due to automated view recycling and efficient memory management compared to rendering everything inside two parallel static columns.]
**Action:** [Next time you encounter a `ScrollView` containing parallel mapped views to create a masonry layout, consider converting it directly into `<MasonryFlashList>`.]

## 2024-05-18 - [Memoize Expensive Filtering and Extract Constants in Explore]
**Learning:** [In React Native component files like `app/(tabs)/explore.tsx`, inline array filtering within the render body executes on every render. If the filtering includes constant string operations (e.g. `searchQuery.toLowerCase().trim()`) inside the `.filter()` callback, it allocates redundant strings and performs O(N) string processing unnecessarily on every render cycle.]
**Action:** [Next time you encounter inline filtering in a functional component, explicitly check if it depends on reactive state. If so, wrap the filtering in `useMemo` and aggressively pull out constant string operations (`.toLowerCase()`, `.trim()`) outside of the `.filter()` iteration block.]
