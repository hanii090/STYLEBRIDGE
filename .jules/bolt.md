
## 2024-05-18 - [Wardrobe List Performance]
**Learning:** The Saved Looks grid, when using FlatList, can suffer performance bottlenecks when users have many saved high-resolution images. FlatList doesn't recycle views aggressively enough out of the box for such cases.
**Action:** Used MasonryFlashList from @shopify/flash-list which provides immediate memory and frame rate benefits by aggressively recycling image card components.
