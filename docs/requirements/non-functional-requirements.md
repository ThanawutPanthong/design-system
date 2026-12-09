# Non-functional requirements

| Area | Verification |
| --- | --- |
| Reproducibility | Compare outputs from repeated clean builds with identical normalized inputs and tool versions. Inspect manifests and artifact hashes, including generated data ordering. |
| Security | Validate untrusted JSON at ingestion. Reject unsafe keys, executable content, unsafe style values and URLs. Bound input size, recursion and reference traversal. Constrain output paths and check package contents for secrets and unrelated files. |
| Performance | Measure token and recipe resolution, compilation, theme initialization, representative renders, generated size and Web and Native bundles. Establish baselines before budgets. Exercise dynamic states without materializing every possible combination. |
| Accessibility | Verify applicable keyboard and focus interaction, screen reader semantics, contrast, reduced motion, touch targets, scalable text and layout resilience. Use WCAG 2.2 AA for Web and verify VoiceOver, TalkBack, text scaling, focus and touch behavior on the supported Native platforms. |
| Platform fidelity | Use shared semantic expectations and platform-specific visual baselines with documented tolerances. Verify input behavior, state appearance, narrow layouts and long labels. |
| Type and dependency integrity | Strict TypeScript, explicit public exports, Nx constraints and tests on clean independent consumers. Preserve callbacks, refs, consumer overrides and platform-specific types. |
| Diagnostics | Assert stable codes and severity, source path and relevant invalid value/reference, expected format, affected platform/component/slot/property and actionable resolution where applicable. |
| Compatibility | Review schema, token and SDK SemVer separately where applicable. Include component behavior, visual/layout changes and platform version drops in release review. Retain previous immutable artifacts and migration guidance. |
| Test quality | Test significant behaviors and failure cases first where practical. Aim for 90% line and branch coverage in critical schema, token, recipe and compiler diagnostic logic. Report measured results and evidence gaps. |
