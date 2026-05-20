## 2024-05-18 - [Replace ScrollView + Left/Right Col with MasonryFlashList]
**Learning:** [Replacing manually split columns inside a `<ScrollView>` with `@shopify/flash-list`'s `<MasonryFlashList>` component is significantly more performant due to automated view recycling and efficient memory management compared to rendering everything inside two parallel static columns.]
**Action:** [Next time you encounter a `ScrollView` containing parallel mapped views to create a masonry layout, consider converting it directly into `<MasonryFlashList>`.]
## 2024-05-19 - [Memoize Derived Collections with useMemo and Hoisted String Ops]
**Learning:** In React Native, filtering large datasets continuously on every render causes significant lag when complex operations like `.toLowerCase().trim()` are re-evaluated for every item. Wrapping the filter in `useMemo` and hoisting constant string allocations outside the `.filter` loop drastically reduces GC overhead and re-computation time.
**Action:** When filtering arrays based on reactive state (like search queries or filters), always extract constant operations outside the loop and wrap the result in `useMemo`.
