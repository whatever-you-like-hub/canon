---
'@canon/react': patch
---

Make the unchecked Checkbox outline visible: it now uses the `icon/low` token (at least 3:1 against page surfaces) instead of `border/default`, borrowing an icon token because no border token reaches 3:1. Hover uses `icon/default`.
