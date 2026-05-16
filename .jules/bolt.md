## 2024-05-18 - [Replace ScrollView + Left/Right Col with MasonryFlashList]
**Learning:** [Replacing manually split columns inside a `<ScrollView>` with `@shopify/flash-list`'s `<MasonryFlashList>` component is significantly more performant due to automated view recycling and efficient memory management compared to rendering everything inside two parallel static columns.]
**Action:** [Next time you encounter a `ScrollView` containing parallel mapped views to create a masonry layout, consider converting it directly into `<MasonryFlashList>`.]

## 2026-05-16 - [Extract constant string operations from array filter loops]
**Learning:** [When filtering an array in a React component using reactive states like `searchQuery` or `selectedFilter`, performing constant string transformations (like `toLowerCase().trim()`) inside the filter callback causes redundant O(N) operations. If the filter logic also depends on multiple reactive values, directly returning the filtered array in the component body triggers these calculations on every re-render.]
**Action:** [Next time you need to filter a large list based on text inputs, wrap the operation in a `useMemo` hook and extract any constant state transformations (e.g., `const q = searchQuery.toLowerCase().trim();`) outside the `.filter()` loop to guarantee O(n) rendering optimization instead of wasting CPU cycles.]
