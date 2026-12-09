---
status: accepted
---

# Reading Figma components to check recipes

The owner approved reading styles and components from the Figma REST API on 2026-12-09. Before this, the BBL button sizes and shadows were copied from Figma by hand, and nothing showed when the two drifted apart.

`packages/figma-tokens` now fetches the text and effect styles. Effect styles become elevation tokens. Typography still comes from the type scale variables, which every text style binds, and the text styles are checked against those tokens. The REST API lists styles only after the library is published, so until then the fetch skips them and the elevations stay in `configs/design-system.bbl.base.json`. It also fetches the component sets listed in `packages/figma-tokens/figma-components.json` and reduces each variant to the values a recipe can match. The reduced file is committed, because CI has no Figma token and a designer change should show as a diff.

`pnpm check:figma` resolves the BBL recipes through the Universal Core and compares them with that file. It reports each difference and each Figma component or variant the SDK lacks. It never writes recipes. Figma variants, the overlay colors used for states, and component props differ from the SDK API, so a person maps them and decides what to change. Loading, keyboard focus, touch targets and platform behavior do not exist in Figma and stay with the recipes.

The check reports without failing CI while known differences remain. It lives in the root scripts, because the Nx rules keep `packages/figma-tokens` free of SDK packages and keep the SDK free of Figma.

Figma text decoration such as the Hyperlink underline has no place in the Universal JSON typography token. [ADR 0015](0015-figma-button-variants.md) adds a `textDecoration` style property, which the check compares.
