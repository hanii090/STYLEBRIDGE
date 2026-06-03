## 2024-05-18 - [Replace ScrollView + Left/Right Col with MasonryFlashList]
**Learning:** [Replacing manually split columns inside a `<ScrollView>` with `@shopify/flash-list`'s `<MasonryFlashList>` component is significantly more performant due to automated view recycling and efficient memory management compared to rendering everything inside two parallel static columns.]
**Action:** [Next time you encounter a `ScrollView` containing parallel mapped views to create a masonry layout, consider converting it directly into `<MasonryFlashList>`.]

## 2024-06-03 - [Extract Constant Variables from Array Maps/Filters]
**Learning:** [When mapping or filtering over large arrays inside React render loops, keeping statically determinable expressions (like normalizing a search query via `toLowerCase().trim()`) inside the callback loop causes redundant object allocations and CPU string processing for every single item iterated over.]
**Action:** [Next time you encounter a `.map()` or `.filter()` loop operating on application state strings (like queries or selected filters), always check if any string manipulation on the external scope variables can be hoisted *outside* the callback to convert an O(N) processing cost into an O(1) processing cost relative to the array length.]
