# Configuration reference

Use [the editable template](../configs/design-system.template.json) for a new configuration and [the reference design](../configs/design-system.json) for a complete Button and TextInput example. The [JSON Schema](../configs/design-system.schema.json) defines field names, value shapes, and supported types.

| Field | Purpose |
| --- | --- |
| `$schema`, `schemaVersion` | Editor validation and configuration format version |
| `metadata` | Human-readable identification and provenance |
| `tokens` | Typed values and aliases for design decisions |
| `themes` | Named snapshots, default selection and light/dark system mapping |
| `breakpoints` | Named thresholds used by responsive recipes |
| `components` | Slots, defaults, variants and ordered state and responsive rules |
| `platformOverrides` | Target-specific token values and other schema-supported adjustments |

Validate a local file with `pnpm validate:config path/to/design.json`. The validator checks alias resolution, cycles, mode references and recipe constraints alongside JSON Schema structure. [Format and validation guide](specifications/universal-design-system.md) · [Schema versioning](specifications/schema-versioning.md)
