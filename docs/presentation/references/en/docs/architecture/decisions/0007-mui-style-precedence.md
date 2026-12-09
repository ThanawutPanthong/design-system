---
status: accepted
---

# MUI theme rules and consumer precedence

Use MUI's modular cascade layers and emit recipe rules in universal precedence order with zero-specificity predicates. The theme layer wins over MUI's base styles, and the separate `sx` layer preserves consumer overrides without increasing selector specificity. Use CSS media queries for system appearance so the palette and recipe styles are ready in the server-rendered page. [MUI adapter](../../adapters/mui.md)
