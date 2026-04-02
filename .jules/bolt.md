## 2024-05-18 - [Replace ScrollView + Left/Right Col with MasonryFlashList]
**Learning:** [Replacing manually split columns inside a `<ScrollView>` with `@shopify/flash-list`'s `<MasonryFlashList>` component is significantly more performant due to automated view recycling and efficient memory management compared to rendering everything inside two parallel static columns.]
**Action:** [Next time you encounter a `ScrollView` containing parallel mapped views to create a masonry layout, consider converting it directly into `<MasonryFlashList>`.]

## 2024-05-24 - [FlatList vs ScrollView for small capped lists]
**Learning:** [Replacing a `ScrollView` with a `FlatList` for explicitly small, capped lists (e.g., `array.slice(0, 8)`) actually *degrades* performance. The initialization overhead of `FlatList` outweighs its view-recycling benefits for very small item counts.]
**Action:** [Next time you see a `ScrollView` rendering a small, strictly capped list of items, do NOT attempt to optimize it by converting it to a `FlatList`.]
