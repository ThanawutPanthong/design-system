---
status: accepted
---

# Figma as the source of BBL design values

The Figma token package and the SDK were researched separately and have the same owners, so they now share one private repository. Figma variables are the source of BBL design values. MUI and React Native receive them through the SDK only, which avoids two themes with different color mappings.

`packages/figma-tokens` converts the resolved light and dark values to Universal JSON and merges them with `configs/design-system.bbl.base.json`. The base file owns the component recipes, the values Figma lacks, and the aliases from SDK names to Figma tokens. Figma primitives are resolved before conversion, so consumers cannot bind to them.

The result, `configs/design-system.bbl.json`, is committed for review. CI regenerates it and fails when it differs. The reference configuration stays separate because the SDK tests depend on its values.

Figma draws a pressed button by laying a transparent color over it, while a recipe replaces the background. The converter blends the two colors into `semantic.color.actionPressed`.

A theme mode accepts up to 1024 token overrides instead of 256. The BBL dark mode already needs 252. Existing configurations remain valid.
