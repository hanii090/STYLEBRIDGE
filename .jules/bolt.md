## 2024-05-18 - [Replace ScrollView + Left/Right Col with MasonryFlashList]
**Learning:** [Replacing manually split columns inside a `<ScrollView>` with `@shopify/flash-list`'s `<MasonryFlashList>` component is significantly more performant due to automated view recycling and efficient memory management compared to rendering everything inside two parallel static columns.]
**Action:** [Next time you encounter a `ScrollView` containing parallel mapped views to create a masonry layout, consider converting it directly into `<MasonryFlashList>`.]

## 2024-05-19 - [Memoize List Filtering]
**Learning:** [When filtering arrays based on a string query, extract constant operations like `searchQuery.toLowerCase().trim()` outside the `.filter()` callback to avoid redundant object allocations and processing on every mapped item. Also, memoize the filtered array using `useMemo` to prevent recalculation on unrelated renders.]
**Action:** [Next time you see an unmemoized array `.filter()` operation inside a React functional component render body, extract string operations and wrap it in a `useMemo` block.]
