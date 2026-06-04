## 2024-05-18 - [Replace ScrollView + Left/Right Col with MasonryFlashList]
**Learning:** [Replacing manually split columns inside a `<ScrollView>` with `@shopify/flash-list`'s `<MasonryFlashList>` component is significantly more performant due to automated view recycling and efficient memory management compared to rendering everything inside two parallel static columns.]
**Action:** [Next time you encounter a `ScrollView` containing parallel mapped views to create a masonry layout, consider converting it directly into `<MasonryFlashList>`.]

## 2026-06-04 - [Python Linter Regression]
**Learning:** Running `black`, `isort`, and `flake8` globally on existing backend files (like `scraper.py`) can unexpectedly strip necessary imports (e.g., `Optional`, `random`) or otherwise break functionality, leading to a complete test failure.
**Action:** Only run linters/formatters on the specific lines/functions you modify, or carefully review the diff after running them to ensure no regressions are introduced before committing. If `flake8` reports unused imports in a legacy file, do not blindly remove them without verifying they are truly unused, and suppress conflicting errors like `E501` when using `black`.
