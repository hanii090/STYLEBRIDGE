## 2024-05-18 - [Replace ScrollView + Left/Right Col with MasonryFlashList]
**Learning:** [Replacing manually split columns inside a `<ScrollView>` with `@shopify/flash-list`'s `<MasonryFlashList>` component is significantly more performant due to automated view recycling and efficient memory management compared to rendering everything inside two parallel static columns.]
**Action:** [Next time you encounter a `ScrollView` containing parallel mapped views to create a masonry layout, consider converting it directly into `<MasonryFlashList>`.]

## 2024-05-19 - [Hoisting Constant Operations from Filter/Map Loops]
**Learning:** [When executing `.filter()` or `.map()` methods on arrays (especially derived state like `filteredItems`), constant string operations like `searchQuery.toLowerCase().trim()` executed inside the callback are recalculated for every item, causing redundant String object allocations (O(n)).]
**Action:** [Always hoist constant variable derivations outside the array loop to O(1) before returning the array iteration, especially when combined with `useMemo` in React.]
