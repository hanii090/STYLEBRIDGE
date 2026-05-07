## 2024-05-18 - [Replace ScrollView + Left/Right Col with MasonryFlashList]
**Learning:** [Replacing manually split columns inside a `<ScrollView>` with `@shopify/flash-list`'s `<MasonryFlashList>` component is significantly more performant due to automated view recycling and efficient memory management compared to rendering everything inside two parallel static columns.]
**Action:** [Next time you encounter a `ScrollView` containing parallel mapped views to create a masonry layout, consider converting it directly into `<MasonryFlashList>`.]

## 2024-05-18 - [Optimize Array Filtering in Render]
**Learning:** [When filtering arrays based on dynamic state variables (like search queries) in React functional components, wrapping the operation in a `useMemo` hook prevents expensive and redundant array iterations during unrelated component re-renders.]
**Action:** [Next time you see a `.filter()` method called directly in the body of a React component, evaluate whether it should be memoized using `useMemo` to eliminate unnecessary CPU overhead.]

## 2024-05-18 - [Extract Constant String Operations Outside Loops]
**Learning:** [When filtering arrays based on string transformations (e.g., `.toLowerCase().trim()`), these constant operations should be hoisted out of the callback function. Executing them inside the callback unnecessarily performs identical string allocations and operations for every single item mapped or filtered.]
**Action:** [Next time you see `.toLowerCase()` or similar operations inside an iterative method callback like `.map()` or `.filter()`, extract them into variables just before the loop.]
