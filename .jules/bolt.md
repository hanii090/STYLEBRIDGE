## 2024-05-18 - [Replace ScrollView + Left/Right Col with MasonryFlashList]
**Learning:** [Replacing manually split columns inside a `<ScrollView>` with `@shopify/flash-list`'s `<MasonryFlashList>` component is significantly more performant due to automated view recycling and efficient memory management compared to rendering everything inside two parallel static columns.]
**Action:** [Next time you encounter a `ScrollView` containing parallel mapped views to create a masonry layout, consider converting it directly into `<MasonryFlashList>`.]

## 2024-05-18 - [Memoize Array Filtering in React Components]
**Learning:** [When filtering arrays based on reactive state (like search queries) inside React functional components, failing to wrap the operation in `useMemo` causes the entire array to be re-filtered on every single render. Furthermore, calling operations like `.toLowerCase().trim()` inside the `.filter()` callback loop leads to unnecessary, redundant string allocations and calculations per item.]
**Action:** [Next time you encounter array filtering in a render function, wrap it in `useMemo` and extract any constant operations (like parsing search queries) outside the callback loop.]
