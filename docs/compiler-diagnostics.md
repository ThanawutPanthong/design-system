# Compiler diagnostics

Run `pnpm validate:config path/to/design.json` for source errors. Run the compiler or a platform generation command to see which declarations the target can apply.

| Diagnostic | Meaning and response |
| --- | --- |
| `FALLBACK_APPLIED` | The target used the configured fallback. Check the compatibility report for the emitted result. |
| `REQUIRED_PROPERTY_UNSUPPORTED` | A required declaration has no supported projection. Correct the value or supply a supported fallback before regenerating. |
| `UNSUPPORTED_PROPERTY`, `UNSUPPORTED_COMPONENT_STATE`, `UNSUPPORTED_NATIVE_TOKEN` | The target omitted an optional declaration. Review the affected platform, property and source path. |
| `MUI_SYSTEM_GLOBAL_VALUES` | Non-palette global values diverge between system modes. The MUI system-mode preset uses the light globals. Explicit named mode selection uses each mode's resolved values. |

Diagnostics report severity, code, source path and target where applicable. Review `reports/compilation-report.json` and `reports/compatibility-report.json` for automated checks. [Compiler contract and artifact layout](architecture/compiler.md)
