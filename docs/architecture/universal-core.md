# Universal Core

The private `@design-system/core` module runs in plain Node and uses standard JavaScript data structures. The schema and Core share token evaluation so validation and resolution use the same rules for references, composites, dependencies and cycles.

## Engine interface

```ts
import { createDesignSystemEngine } from '@design-system/core';

const result = createDesignSystemEngine(untrustedInput);
if (!result.ok) {
  throw new Error(JSON.stringify(result.diagnostics));
}

const button = result.engine.resolveComponent('button', {
  mode: 'system',
  systemAppearance: 'dark',
  platform: 'android',
  width: 800,
  states: { pressed: true },
});
```

- `validateDesignSystem` is available independently. Construction calls it and snapshots a valid configuration. Results are immutable and later edits to the source do not change the engine.
- `resolveToken` returns the typed value, effective source path and sorted direct token dependencies. Follow those dependencies using the same context for a transitive graph. `resolveTokens` returns the complete dictionary.
- `resolveTheme` returns the selected name, target, theme metadata, tokens and breakpoint thresholds. An omitted mode selects the configured default. A request for system mode uses the supplied appearance mapping and defaults to the configured mode when no signal is available.
- `resolveComponent` evaluates one recipe with its default and explicit variants, state flags, optional viewport width and target. It returns slot declarations with values, optional fallbacks, required flags and the source path of each winning declaration. A target is optional when querying the universal recipe.
- `prepareComponent` exposes those same ordered layers with resolved values and unselected conditions for compilation. `createDesignSystemEngineFromJson` uses the strict JSON input path.
- `getInteractionEligibility` computes activation and editing separately from styling. Disabled always blocks activation and editing. Read-only blocks editing. Integrations can opt into blocking activation during loading.
- Invalid construction returns diagnostics. Invalid queries throw `ResolutionError` with a structured diagnostic. `getDiagnostics` returns the construction snapshot and query errors carry their own diagnostic so query order does not affect other callers.

The engine memoizes token values, token dictionaries, themes and breakpoint thresholds per mode and target. Resolving a component reads only the winning style declarations and the token dependencies they need after initial validation. Compiler capability checks will decide whether to use the resolved primary value, fallback or an error for the target. [Recipe precedence](../specifications/state-resolution.md) · [Platform overrides](../specifications/platform-overrides.md)
