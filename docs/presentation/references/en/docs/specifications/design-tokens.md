# Design tokens

The token format adopts a documented subset of DTCG 2025.10 inside the Universal JSON envelope. Primitive tokens define source values, semantic tokens name design roles, and component tokens allow local design decisions. Each leaf defines an explicit `$type` and `$value`. A leaf may carry `$description`, `$deprecated`, and namespaced `$extensions`. [DTCG Format Module](https://www.designtokens.org/tr/2025.10/format/) · [DTCG Color Module](https://www.designtokens.org/tr/2025.10/color/)

| Type | Supported representation |
| --- | --- |
| `color` | sRGB and Display P3 with three finite components in [0, 1], optional alpha in [0, 1] and optional six-digit hex metadata. |
| `dimension` | Numeric value with a `px` or `rem` unit. |
| `duration` | Non-negative value with an `ms` or `s` unit. |
| `number` | Finite numeric value. Usage can impose a range such as opacity in [0, 1]. |
| `cubicBezier` | Four numeric coordinates. Both x coordinates are in [0, 1]. |
| `fontFamily`, `fontWeight` | A family name or ordered list of names, and a weight from 1–1000 or a supported keyword. Family names use the conservative characters listed in the schema. Font assets and registration are platform concerns. |
| `strokeStyle` | Enumerated stroke keywords. Custom stroke objects are deferred. |
| `typography` | Family, size, weight, letter spacing and numeric line-height ratio. |
| `border`, `transition` | Typed component fields for border color, width and stroke, or duration, delay and timing function. |
| `shadow` | One layer or ordered layers with color, offsets, blur and spread, with optional inset. |
| `gradient` | Ordered stops with a color and numeric position in [0, 1]. Phase 2 rejects out-of-range positions. Placement and rendering remain target concerns. |

A brace alias such as `{semantic.color.action}` refers to a whole token relative to the root of `tokens`. A composite field can use a whole-token reference of the field's expected type. A reference to a group, absent token or incompatible type is invalid. The validator follows dependencies and reports cycles in the base, named modes and effective platform contexts. It checks typed overrides even when a later layer replaces them.

Category names such as palette, spacing, grids, touch targets, aspect ratio, elevation, layer levels and density are organizational group names or semantic roles. They reuse these typed values. Iconography metadata can live in namespaced extensions. A responsive breakpoint references a typed dimension token constrained to non-negative px in every context.

Advanced DTCG features deferred from this subset include JSON Pointer references, inherited group types, group extension, group-root tokens, alias expansion inside composite arrays and the DTCG Resolver file format. Unsupported syntax is rejected. Full DTCG conformance would require a broader implementation and dedicated verification.
