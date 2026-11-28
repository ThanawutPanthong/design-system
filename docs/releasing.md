# Build and verify a release

The local distribution uses the specification's temporary name, `@company/design-system`. It includes ESM Web, Native, tokens and schema entry points, TypeScript declarations, the input configuration and compiler artifacts. The manifest is private and unlicensed pending a release decision.

## Local build

```sh
pnpm install --frozen-lockfile
pnpm package:build
pnpm package:verify --out-dir artifacts
```

The default build reads the [distribution version](../distribution/package.json). The current version writes `artifacts/company-design-system-1.2.0.tgz`. To build a distinct design revision, pass `--config path/to/design.json --version 1.3.0 --out-dir path/to/artifacts`. An existing archive can be reused when a rebuild is byte-identical. A conflicting rebuild exits with an error and preserves the original archive. The build prints the npm integrity value and validates the pack file list.

In CI, config validation, compilation, lint, TypeScript, unit and integration tests, Native bundle auditing, and the Chromium visual suite run before `pnpm package:verify`. The package verifier uses real npm installs in independent Node, Vite, Next.js and Expo projects. It compares two builds of the reference archive, checks peer and bundle isolation, verifies typings, and rebuilds the three apps with the baseline, upgraded and restored artifacts. The verifier creates the purple test configuration at the next minor version in a temporary directory. It preserves the archives with `--out-dir`.

## Version and review

Use SemVer for the package and review visual and behavioral compatibility alongside TypeScript APIs and supported peers. An additive token or recipe option can be a minor version. Removing a token or variant, changing required consumers, or introducing a layout change that exceeds agreed constraints can require a major version. A compatible correction can be a patch. Use [the changelog](../distribution/CHANGELOG.md) to record the effects of each version and update the [migration guide](migration-guide.md) when a consumer needs to take action.

## Registry approval

Publication requires approval of the package name, registry, visibility, license, release version and exact tarball. Apply the approved metadata, rerun verification, and retain the archived hash and release notes. Use the approved registry's secure authentication in the publishing environment. Review the device acceptance evidence and the supported-component scope before release. [Outstanding acceptance criteria](implementation-plan.md)

Consumers install the approved immutable tarball or registry version and rebuild. See the [migration guide](migration-guide.md) for the upgrade and rollback procedure.
