# Migration and design updates

The validator currently accepts Universal JSON schema version `1.0.0`. Keep schema version, design configuration revision, compiler version and SDK package version distinct. [Schema versioning](specifications/schema-versioning.md)

For a compatible design update, validate the changed configuration, generate the target artifacts, and run the Web and Native checks. Review the visual fixtures and adapter diagnostics for unintended layout or behavior changes. An independent consumer adopts a design snapshot by installing the updated SDK and rebuilding its application.

The upgrade fixture moves the primary action from blue to purple, the Button radius from 8 to 12, and its minimum height from 44 to 48. To exercise the change, run `pnpm package:verify --out-dir artifacts`. The command builds the current candidate and the next minor fixture. Install the baseline tarball in an independent app and build it. Install the upgrade tarball, rebuild, and review sizes, spacing and interactive states using the same component source.

To roll back, reinstall the original immutable archive and rebuild. Use the corresponding exact version when installing from an approved registry. Redeploy the rebuilt Web app or ship a new mobile release or approved OTA update as appropriate. Previously deployed apps retain the design snapshot they were built with. [Implementation and verification evidence](implementation-plan.md)
