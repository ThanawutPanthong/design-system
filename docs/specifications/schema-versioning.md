# Schema versioning

| Identity | Purpose |
| --- | --- |
| `schemaVersion` | Identifies the Universal JSON contract. The Phase 2 validator accepts exactly `1.0.0`. |
| `metadata.version` | Identifies a design configuration revision using a three-part numeric version. |
| SDK package version | Tracks the distributed code and immutable design snapshot independently of schema and configuration versions. |
| Compiler version | Identifies the compiler implementation and compatibility in generated artifacts. |

Changing the schema version requires an explicit validator update and, for incompatible changes, a documented migration. A migration should accept a specific older version and return a new configuration and diagnostics. Validate the original and migrated data against their respective schemas. Preserve source data and run the conversion as a deliberate build-time operation. No migrations are needed for the initial single supported version.

Version changes must consider token names, recipe options, component behavior and adapter support as well as TypeScript interfaces. Package SemVer and release gates are defined in the distribution phase.
