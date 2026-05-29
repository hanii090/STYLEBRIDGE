## 2024-05-18 - [Replace ScrollView + Left/Right Col with MasonryFlashList]
**Learning:** [Replacing manually split columns inside a `<ScrollView>` with `@shopify/flash-list`'s `<MasonryFlashList>` component is significantly more performant due to automated view recycling and efficient memory management compared to rendering everything inside two parallel static columns.]
**Action:** [Next time you encounter a `ScrollView` containing parallel mapped views to create a masonry layout, consider converting it directly into `<MasonryFlashList>`.]

## 2026-05-29 - [Optimize Array Filtering with useMemo]
**Learning:** [Extracting constant operations like 'toLowerCase().trim()' outside of .filter() callbacks and wrapping the array computation in useMemo prevents redundant object reallocations and recalculations on every mapped item.]
**Action:** [Next time you need to filter large arrays based on reactive states, use useMemo and extract constant string manipulations before the loop.]
