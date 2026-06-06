## 2024-05-18 - [Replace ScrollView + Left/Right Col with MasonryFlashList]
**Learning:** [Replacing manually split columns inside a `<ScrollView>` with `@shopify/flash-list`'s `<MasonryFlashList>` component is significantly more performant due to automated view recycling and efficient memory management compared to rendering everything inside two parallel static columns.]
**Action:** [Next time you encounter a `ScrollView` containing parallel mapped views to create a masonry layout, consider converting it directly into `<MasonryFlashList>`.]

## 2024-05-18 - [Memoize Derived List Arrays and Extract Static Operations]
**Learning:** [In React components, deriving a filtered array on every render using `.filter` where the callback performs static string operations (like `toLowerCase().trim()`) creates massive overhead and unnecessary object allocations during unrelated re-renders.]
**Action:** [Next time you encounter a list mapping/filtering derived from reactive state, wrap it in a `useMemo` hook and ensure any operations that remain constant across all list items are extracted outside of the loop.]
