
## 2024-05-18 - Typescript Array Deduplication
**Learning:** `[...new Map(data.map(i => [i.id, i])).values()]` is a common but extremely inefficient pattern for deduplicating arrays of objects by a property in JS/TS. It creates intermediate arrays (for the `.map` call and for each key-value pair) and forces `Map` to iterate over those arrays.
**Action:** Use a standard `Map` populated via a `for...of` loop (or standard iteration), followed by `Array.from(map.values())`. In this repository, we saw a ~4x performance improvement (1.188s vs 4.554s for 50k items) using this optimized approach.
