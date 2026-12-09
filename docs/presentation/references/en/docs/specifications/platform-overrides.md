# Platform overrides

Target identifiers are `web`, `native`, `ios` and `android`. Web uses the Web layer. Native targets apply the shared Native layer followed by the relevant OS layer.

At each applicable target layer, a document-level token override can replace a declared value. The order is base token, mode override, shared target override, then OS override when applicable. Alias resolution uses the effective value after all layers. Each token override must preserve the original type. Validation checks every named mode and the effective Web, iOS and Android inputs.

For styles, the universal recipe resolves first. Within each applicable target layer, recipe-level `platformOverrides` apply before document-level component overrides for that layer. Overrides refer to declared component and slot names. The schema permits all universal fields within each target, plus typed `cursor` and `gridTemplateColumns` on Web and numeric `elevation` on shared Native and Android. Shared Native declarations are still subject to capability checks on both operating systems.

Adapters own conversion and capability diagnostics. Preserve explicit units until the adapter. Breakpoint thresholds use non-negative px. Web uses the CSS units in the token. Native conversion treats approved px values as logical dimensions. Native rem needs an explicit baseline or a configured fallback. Precise conversion and version-dependent capability classifications belong to the adapter phases.

Recipes can use logical directions for layouts that need to adapt to reading direction. Actual RTL and font handling depend on platform and launch requirements. Use the [platform strategy](../architecture/platform-strategy.md) for accessibility verification.
