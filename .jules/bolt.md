## 2024-05-18 - [Replace ScrollView + Left/Right Col with MasonryFlashList]
**Learning:** [Replacing manually split columns inside a `<ScrollView>` with `@shopify/flash-list`'s `<MasonryFlashList>` component is significantly more performant due to automated view recycling and efficient memory management compared to rendering everything inside two parallel static columns.]
**Action:** [Next time you encounter a `ScrollView` containing parallel mapped views to create a masonry layout, consider converting it directly into `<MasonryFlashList>`.]

## 2024-05-18 - [Extract static array mapping/filtering outside of loops]
**Learning:** [When mapping or filtering over arrays in functional components (e.g. search filters), inline operations like `string.toLowerCase().trim()` executed on the static criteria inside the `.filter()` callback create redundant allocations and operations for every iteration.]
**Action:** [Next time you encounter a `.filter()` or `.map()` based on query strings or active filters, extract the query normalization outside the loop and wrap the entire array construction in `useMemo` to prevent unneeded recalculations.]
