# Universal Design System JSON 1.0.0

Universal JSON is the canonical design input. The [schema](../../configs/design-system.schema.json) uses JSON Schema Draft 2020-12. The [reference configuration](../../configs/design-system.json) demonstrates Button and TextInput. The [editable template](../../configs/design-system.template.json) validates as shipped.

| Top-level field | Meaning |
| --- | --- |
| `schemaVersion` | Required format version. The current validator accepts `1.0.0`. |
| `metadata` | Required design system name and configuration version, with an optional description. |
| `tokens` | Required nonempty primitive, semantic and component groups. |
| `themes` | Required named modes, default selection and system preference mapping. |
| `components` | Required map of one or more component recipes. |
| `breakpoints` | Optional map of names to dimension token references. |
| `platformOverrides` | Optional target-specific token values and component slot styles. |
| `extensions` | Optional reverse-domain-style namespaced JSON metadata. |
| `$schema` | Optional local editor hint. The supplied examples use `./design-system.schema.json`. |

Names are case sensitive and contain 1–64 ASCII letters, digits, hyphens or underscores, starting with a letter or digit. Token aliases use dot-separated names. Unsafe keys are forbidden throughout, including extension payloads. Use extension data for metadata only. The validator treats it as inert JSON.

## Validation

Run `pnpm validate:config` from the workspace root to check the reference and the template. To validate other files, pass their paths after the command. The CLI exits nonzero on a failure and reports the file, JSON Pointer, diagnostic code and relevant mode and platform.

Build tools can use the internal `parseDesignSystem` for untrusted UTF-8 JSON and `validateDesignSystem` for already parsed JSON-compatible data. Parsing rejects duplicate keys, comments, trailing commas and oversized input before structural and semantic checks. In-memory validation rejects cycles, sparse arrays, accessors, custom prototypes and non-finite values. Both paths enforce depth, container, node and token limits. The result returns validated input by reference. Treat it as an immutable snapshot and revalidate edited copies.

## Future extractor contract

An extractor may emit deterministic UTF-8 JSON conforming to this versioned envelope. Map stable design identifiers to valid token paths and independent logical recipe slots. Emit explicit typed token leaves and preserve aliases, references and token identity across updates. Exporter-specific metadata goes in an extension namespace. Sort map keys consistently for reproducibility and preserve the authored order of recipe arrays. The extractor can validate fixtures with the same CLI and consume diagnostic paths without loading React or either adapter.

- [Design tokens](design-tokens.md)
- [Themes and modes](theme-modes.md)
- [Component recipes](component-recipes.md)
- [State resolution](state-resolution.md)
- [Platform overrides](platform-overrides.md)
- [Schema versioning](schema-versioning.md)
