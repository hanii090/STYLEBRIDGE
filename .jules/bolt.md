## 2024-05-18 - [Replace ScrollView + Left/Right Col with MasonryFlashList]
**Learning:** [Replacing manually split columns inside a `<ScrollView>` with `@shopify/flash-list`'s `<MasonryFlashList>` component is significantly more performant due to automated view recycling and efficient memory management compared to rendering everything inside two parallel static columns.]
**Action:** [Next time you encounter a `ScrollView` containing parallel mapped views to create a masonry layout, consider converting it directly into `<MasonryFlashList>`.]

## 2025-05-20 - Use pre-allocated Arrays instead of Array.from() for repetitive React components
**Learning:** `Array.from({ length: count }).map(...)` incurs high allocation overhead because it allocates an intermediate array with undefined elements before iterating over it using `.map()` to create the actual array of React elements.
**Prevention:** For UI elements such as `CardSkeleton` and `ListItemSkeleton` that render simple arrays based on a count, prefer `const arr = new Array(count)` followed by a standard `for` loop to pre-allocate and populate the array, avoiding redundant iteration and intermediate objects.
