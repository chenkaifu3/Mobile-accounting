# Project Review Notes v1.0

**版本**: 1.0.0
**发布日期**: 2026-01-07

## Fixes Applied
- Scoped transaction card styles to avoid leaking into stats lists.
- Scoped category transaction styles to their container to avoid collisions.
- Removed body flex centering from base styles to prevent layout squeezing.
- Updated Dexie migrations to use bulkPut without clearing data.

Remaining Risks
- Prefer component-level class prefixes for new analytics UI to avoid future collisions.
