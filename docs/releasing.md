# Build and verify a release

The package is `@thanawutpanthong/design-system`, published privately to GitHub Packages with a proprietary license ([ADR 0016](architecture/decisions/0016-github-packages-release.md)). It includes ESM Web, Native, tokens and schema entry points, TypeScript declarations, the input configuration and compiler artifacts. A release bundles the BBL design, `configs/design-system.bbl.json`.

## Local build

```sh
pnpm install --frozen-lockfile
pnpm package:build
pnpm package:verify --out-dir artifacts
```

The default build reads the [distribution version](../distribution/package.json) and the reference design, which `pnpm package:verify` tests in independent apps. A version writes `artifacts/thanawutpanthong-design-system-<version>.tgz`. To build a distinct design revision, pass `--config path/to/design.json --version 1.4.1 --out-dir path/to/artifacts`. An existing archive can be reused when a rebuild is byte-identical. A conflicting rebuild exits with an error and preserves the original archive. The build prints the npm integrity value and validates the pack file list.

In CI, config validation, compilation, lint, TypeScript, unit and integration tests, Native bundle auditing, and the Chromium visual suite run before `pnpm package:verify`. The package verifier uses real npm installs in independent Node, Vite, Next.js and Expo projects. It compares two builds of the reference archive, checks peer and bundle isolation, verifies typings, and rebuilds the three apps with the baseline, upgraded and restored artifacts. The verifier creates the purple test configuration at the next minor version in a temporary directory. It preserves the archives with `--out-dir`.

## Version and review

Use SemVer for the package and review visual and behavioral compatibility alongside TypeScript APIs and supported peers. An additive token or recipe option can be a minor version. Removing a token or variant, changing required consumers, or introducing a layout change that exceeds agreed constraints can require a major version. A compatible correction can be a patch. Use [the changelog](../distribution/CHANGELOG.md) to record the effects of each version and update the [migration guide](migration-guide.md) when a consumer needs to take action.

## Publishing

The owner approved the name, registry, visibility, license and tag-based publishing on 2026-12-09. To release:

1. Set the version in `distribution/package.json` and move the changelog's Unreleased notes under it. A version with a suffix, such as `1.5.0-rc.1`, is a release candidate.
2. Merge to `main` through a pull request, so CI passes.
3. Push a matching tag, for example `git tag v1.5.0-rc.1 && git push origin v1.5.0-rc.1`. Treat a published version as permanent: apps may already depend on it, so never publish different contents under the same version.

The [release workflow](../.github/workflows/release.yml) runs the CI gates, builds the archive from the BBL design, and runs `scripts/check-release-archive.mjs`, which installs the archive in an empty npm project, checks the tag against the version, compares the bundled design with `configs/design-system.bbl.json`, and loads the token and schema entries. It then publishes with the workflow's `GITHUB_TOKEN`, so no publishing token is stored. Release candidates go to the `next` tag and stable versions to `latest`.

Before a stable release, review the device acceptance evidence and the supported-component scope. [Outstanding acceptance criteria](implementation-plan.md)

Consumers install the approved immutable tarball or registry version and rebuild. See the [migration guide](migration-guide.md) for the upgrade and rollback procedure.
