## 2024-05-18 - [Replace ScrollView + Left/Right Col with MasonryFlashList]
**Learning:** [Replacing manually split columns inside a `<ScrollView>` with `@shopify/flash-list`'s `<MasonryFlashList>` component is significantly more performant due to automated view recycling and efficient memory management compared to rendering everything inside two parallel static columns.]
**Action:** [Next time you encounter a `ScrollView` containing parallel mapped views to create a masonry layout, consider converting it directly into `<MasonryFlashList>`.]

## 2024-05-18 - [Replace Horizontal ScrollView + Map with FlatList]
**Learning:** [When attempting to optimize horizontal lists by replacing a standard `<ScrollView>` mapping with a virtualized list, prefer using React Native's built-in `<FlatList>` over `@shopify/flash-list`'s `<FlashList>` if the latter requires introducing hardcoded container heights to satisfy its deterministic sizing requirements, as hardcoded heights introduce a significant risk of UI clipping or layout regressions across different screen sizes.]
**Action:** [Next time you encounter a horizontal `ScrollView` rendering a list of dynamic items, safely convert it directly to a `<FlatList>` to enable O(1) memory complexity and view recycling without imposing strict, potentially breaking container height constraints.]
