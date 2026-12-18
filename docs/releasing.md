# Build and verify a release

The package is `@thanawutpanthong/design-system`, published to GitHub Packages with a proprietary license and meant to be public ([ADR 0016](architecture/decisions/0016-github-packages-release.md)). It includes ESM Web, Native, tokens and schema entry points, TypeScript declarations, the input configuration and compiler artifacts. A release bundles the BBL design, `configs/design-system.bbl.json`.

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

The owner approved the name, registry and license on 2026-12-09, and public visibility and the manual workflow on 2026-12-14. Treat a published version as permanent: apps may already depend on it, so never publish different contents under the same version. To release:

1. Set the version in `distribution/package.json` and move the changelog's Unreleased notes under it. A version with a suffix, such as `1.5.0-rc.1`, is a release candidate.
2. Merge to `main` through a pull request, so CI passes.
3. On GitHub, open Actions → Release → Run workflow, keep the branch on `main`, and enter the same version without a `v`, for example `1.5.0-rc.1`.
4. Check that the version is in the repository's [packages](https://github.com/ThanawutPanthong/design-system/packages) and that its tag, for example `v1.5.0-rc.1`, exists.
5. After the first release only, check that the package is public. It should inherit that from the repository, but GitHub's npm page gives private as the default. If it is private, change the visibility in the package settings; a public package cannot be made private again.

Do not create the tag before releasing: the workflow refuses a version whose tag already exists. Never push a `v*` tag on a commit from before this workflow changed, because GitHub runs the workflow file of the tagged commit and the old one publishes.

The [release workflow](../.github/workflows/release.yml) first runs `scripts/check-release-version.mjs`, which stops the release when the version differs from `distribution/package.json` or when its tag or published version already exists. It then runs the CI gates, builds the archive from the BBL design, and runs `scripts/check-release-archive.mjs`, which installs the archive in an empty npm project, checks its version, compares the bundled design with `configs/design-system.bbl.json`, and loads the token and schema entries. It then publishes with the workflow's `GITHUB_TOKEN`, so no publishing token is stored. Release candidates go to the `next` dist-tag and stable versions to `latest`. The last job creates the git tag on the released commit.

If a job before publishing fails, nothing is published; fix the cause and run the workflow again. If only the `tag` job fails, the version is already published: select "Re-run failed jobs", which creates the tag without publishing again.

If the version is published but still has no tag, for example because GitHub refused the tag or `publish` failed after the upload, tag the commit of that run by hand: `git tag v1.5.0-rc.1 <commit> && git push origin v1.5.0-rc.1`.

Before a stable release, review the device acceptance evidence and the supported-component scope. [Outstanding acceptance criteria](implementation-plan.md)

Consumers install the approved immutable tarball or registry version and rebuild. See the [migration guide](migration-guide.md) for the upgrade and rollback procedure.
