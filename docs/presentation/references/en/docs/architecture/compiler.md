# Compiler and adapter contract

The compiler accepts Universal JSON as text. It initializes the Core through strict JSON, schema and semantic validation, then prepares all declared theme modes. The normalized input contains immutable themes, tokens, and ordered recipes with resolved values. Each recipe layer retains its variant, state and width conditions. The compiler does not enumerate state or variant combinations.

## Adapter registration

A build composition registers trusted `DesignSystemAdapter` implementations and selects targets by adapter identifier and platform. The compiler and Core do not load platform frameworks. A single-target build registers and imports only the adapter it needs.

Each adapter declares which of Web, iOS and Android it supports. It receives the same `NormalizedDesignSystem` as every other selected adapter. Its context provides the selected target, optional framework versions, rendering architecture and device features, and the capability-checked modes and recipes for that target. Target-specific outputs should use the context data.

The adapter supplies a capability function for component, slot, state, feature and property requests. Optional `validate` checks constraints before any adapter emits files. `compile` returns text files with relative paths and, optionally, additional structured diagnostics. Any error prevents publication of the entire output set.

## Capability rules

| Adapter response | Compiler behavior |
| --- | --- |
| Direct support | Retain the declaration and record direct support. |
| Equivalent transformation | Retain the declaration for the adapter to transform. |
| Approximate transformation | Retain optional values with a warning. A required value needs an equivalent or supported fallback. |
| Conditional support | Retain the declaration when the selected context meets the condition. Preserve dynamic recipe predicates. |
| Unavailable primary value | Evaluate an explicit fallback as a separate candidate. Report selection or failure. |
| Unsupported optional capability | Emit a warning and skip that declaration or recipe section. |
| Unsupported required capability | Emit an error and stop artifact generation. |

A slot, component, responsive rule or compound can be required through a property it contains. An unsupported state removes layers that require the state to be true and simplifies match-false conditions for that state. Skipped optional declarations leave earlier supported layers available. A reset remains an explicit null so an adapter can preserve it. Adapter-specific accessibility and behavior constraints can emit errors through `validate`.

## Artifact generation

Run `pnpm compile:design-system` to compile the reference configuration into `generated/`. Supply an input file and output directory as positional arguments to change either path. The default invocation generates universal artifacts. The `--web` flag selects the MUI adapter, and `pnpm compile:web` generates that target for the Web provider. The `--native` flag selects both Native targets, and `pnpm compile:native` generates the target presets for the Native provider.

| Output | Contents |
| --- | --- |
| `metadata.json` | Configuration name and version, schema and compiler versions, canonical configuration SHA-256 and selected targets. |
| `manifest.json` | File lengths and SHA-256 digests for the complete payload. |
| `universal/tokens.json` | Resolved token dictionaries keyed by theme mode. |
| `universal/themes.json` | Named themes, system mappings and responsive thresholds. |
| `universal/recipes.json` | Ordered component rules and predicates by mode. |
| `reports/` | JSON compilation and compatibility reports and human-readable diagnostics. |
| `web/`, `native/ios/`, `native/android/` | Files from explicitly registered target adapters under separate directories. |

The compiler produces canonical JSON and stable file ordering. Adapters are responsible for deterministic source text and their own output semantics. Relative artifact paths must be portable. The writer verifies staged files against the manifest, serializes concurrent writers with a directory lock, and replaces only a previously verified generated tree. Modified or extra files cause replacement to fail. An interrupted publish may leave the previous artifact set under the sibling compile lock for recovery. Inspect that directory before clearing a stale lock.

The Phase 4 test adapters serve as contract fixtures. The [MUI adapter guide](../adapters/mui.md) covers the production Web slice. The [Native adapter guide](../adapters/native.md) covers the production Native lowering. The packed-consumer proof has its own phase gate. [Implementation plan](../implementation-plan.md)
