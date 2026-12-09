---
status: accepted
---

# Publishing to GitHub Packages from a tag

The package kept the specification's temporary name, `@company/design-system`, and private, unlicensed metadata until a release decision. On 2026-12-09 the owner approved:

| Decision | Choice |
| --- | --- |
| Name | `@thanawutpanthong/design-system`. GitHub Packages requires the owner's account as the npm scope. |
| Registry and visibility | GitHub Packages, linked to the private repository, so only accounts that can read the repository can install it. |
| License | Proprietary (`UNLICENSED`), internal use only. |
| Publishing | A GitHub Actions workflow on a version tag. |

A release bundles the BBL design, `configs/design-system.bbl.json`. The reference design stays the default for `pnpm package:build` and `pnpm package:verify`, because the verifier's consumer apps assert its exact colors and sizes and its upgrade and rollback fixtures derive from it. The packaging code is the same for both designs, so the release workflow adds a smaller check of the published archive: it installs it in an empty npm project, compares the bundled design with the BBL configuration, matches the tag to the version, and loads the token and schema entries.

The workflow reuses the CI workflow as its first job, so a release passes the same gates as `main`. It publishes with the workflow's `GITHUB_TOKEN` and the `packages: write` permission, so no long-lived publishing token exists. A version with a prerelease suffix goes to the `next` dist-tag and leaves `latest` on the last stable version.

The first release is `1.5.0-rc.1`, because iOS and Android devices have not been verified, and `docs/releasing.md` asks for that evidence before a stable release.
