## 2024-05-18 - [Replace ScrollView + Left/Right Col with MasonryFlashList]
**Learning:** [Replacing manually split columns inside a `<ScrollView>` with `@shopify/flash-list`'s `<MasonryFlashList>` component is significantly more performant due to automated view recycling and efficient memory management compared to rendering everything inside two parallel static columns.]
**Action:** [Next time you encounter a `ScrollView` containing parallel mapped views to create a masonry layout, consider converting it directly into `<MasonryFlashList>`.]
## 2024-05-18 - Avoid N+1 Supabase API Calls in Python
**Learning:** Performing single row `.upsert()` operations iteratively over a list of items causes massive latency (N+1 networking calls).
**Action:** The Supabase Python client accepts a list of dictionaries natively in the `.upsert()` method. Always batch records directly into a single API call for huge performance wins.
