# Supported properties

The schema defines the universal property vocabulary. Each adapter applies its own capability rules, including which slots accept a property. The generated compatibility report is the authoritative result for a particular configuration and target.

| Area | Web | Native |
| --- | --- | --- |
| Color and typography | Palette and typography settings, CSS slot styles | sRGB, native text slots, platform font-family mapping |
| Layout and spacing | CSS sizing and logical spacing, named breakpoints | Logical dimensions, native flex layout and width predicates |
| Borders and elevation | CSS border and shadow styles where mapped | Native borders, Android elevation and conditional box shadow |
| Focus and press | MUI state classes and CSS pseudo-classes | Native event state and a declared pointer capability where needed |
| Motion | CSS values where the slot mapping supports them | Resolved timing for the host component to apply |

Check the exact component and slot before using a property. Configure an explicit fallback for a required property that differs across targets. [Recipe style declarations](specifications/component-recipes.md) · [MUI adapter](adapters/mui.md) · [Native adapter](adapters/native.md) · [Component coverage](requirements/component-coverage.md)
