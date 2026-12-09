# Functional requirements

| Spec | Required outcome and verification |
| --- | --- |
| Phase 2 | Publish a versioned JSON contract, schema, types, valid template and reference configuration. Validate required fields, unknown fields, typed values, token and theme references, slots, variant dimensions, compound conditions and platform overrides. Fail invalid schema versions and invalid fixtures. |
| Phases 2–3 | Support primitive, semantic and component tokens, chained aliases, composites and responsive values. Validate cycles, incompatible types and reference paths. Verify theme overrides propagate through aliases with no source mutation. |
| Phases 2–3 | Support light, dark, system selection and custom/brand modes, with optional density. Verify ordered base styles, defaults and selected variants, compound rules, concurrent states, target overrides and iOS/Android overrides. Document conflict, removal, array and merge semantics. |
| Phase 4 | Compile either target independently, emit deterministic outputs and human/machine diagnostics. Verify equivalent inputs, capability classifications, required errors and reported optional skips. |
| Phase 5 | Generate real MUI theme and explicit recipe mappings. Verify direct MUI APIs, theme utilities, user overrides, light/dark modes, custom theme types, Vite React and Next.js. |
| Phases 6–7 | Produce valid Native styles and recipes, a Native provider and themed components. Verify appearance and responsive changes, OS overrides, slot styles, props, events, refs, native accessibility and input behavior. |
| Phase 8 | Deliver independent playgrounds, shared semantic scenarios, separate visual baselines, real consumer tests, limitations and public API documentation. |
| Phase 9 | Distribute one immutable tarball with isolated exports and declarations. Demonstrate design-only upgrade and rollback with unchanged app component source. Document release approvals and authentication. |

The SDK begins at Universal JSON and ends at independent consumers of the packed npm artifact. `packages/figma-tokens` produces that JSON from Figma variables and styles, and reads Figma components only to check recipes ([ADR 0014](../architecture/decisions/0014-figma-component-check.md)). Figma plugins, automatic synchronization, servers, databases, authentication, portals, billing and runtime remote configuration are outside scope.
