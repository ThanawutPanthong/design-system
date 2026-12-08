# Architecture overview

[PROJECT_SPEC.md](../../PROJECT_SPEC.md) governs scope and acceptance. Phase 0 inspected a greenfield directory containing the specification and AGENTS.md. There was no Git metadata, source code, manifest, lockfile, CI, or test infrastructure.

## Specified architecture

```mermaid
flowchart LR
    JSON[Universal JSON] --> Schema[Structural validation]
    Schema --> Core[Semantic validation and universal resolution]
    Core --> Normalized[Normalized design system]
    Normalized --> MUI[MUI adapter]
    Normalized --> RN[Native adapter]
    MUI --> Web[Generated MUI options and Web SDK]
    RN --> Native[Generated Native recipes and Native SDK]
    Normalized --> Shared[Tokens and schema entry points]
    Web --> SDK[One versioned npm package]
    Native --> SDK
    Shared --> SDK
```

The compiler orchestrates validation, normalization, independent capability evaluation and artifact generation. It records configuration identity, schema and compiler versions, a content hash, and actionable diagnostics. A build produces an immutable configuration snapshot. Providers select precompiled themes and respond to platform preference, viewport and interaction signals. Consumers upgrade by installing a package version and rebuilding.

## Module interfaces

- **Schema** owns the versioned input contract and validates structure. **Core** validates references and constraints, applies theme overrides before following aliases, and resolves typed tokens and ordered recipe rules.
- **Normalized design system** is the shared adapter input. It carries typed values, source paths, and dynamic conditions where needed. The **adapter** interface accepts this input and target context and returns artifacts with diagnostics.
- A **recipe** defines the styles for a component's slots, options and states. A **slot** is a logical part of a component. Each adapter maps that part to the platform's styling interface.
- A **theme mode** is a set of token overrides. System preference selects a mode at runtime. Brand and density composition, consumer-supplied theme policy, and precedence among those dimensions require owner input before the schema is fixed.

## Validation slice

Use one reference configuration for Button and TextInput, mapping TextInput to MUI TextField and its documented input-related slots. Exercise explicit and automatic theme selection, compound states, app-level style overrides, and Native event and ref forwarding. Pack an internal tarball and verify independent installs before expanding component coverage. See the [phase gates](../implementation-plan.md).

## Future compatibility

The documented, versioned JSON contract is the interface to `packages/figma-tokens`, which converts Figma variables. Keep schema, configuration, compiler and SDK version identities distinct. Define migration behavior and support explicit version rejection. Keep React, application code and adapter internals out of the JSON contract. Keep Figma inside that package. Remote configuration and infrastructure are outside this project.
