---
status: accepted
---

# Publishing to GitHub Packages from a manual workflow

The package kept the specification's temporary name, `@company/design-system`, and private, unlicensed metadata until a release decision. The owner approved these choices on 2026-12-09 and amended visibility and publishing on 2026-12-14:

| Decision | Choice |
| --- | --- |
| Name | `@thanawutpanthong/design-system`. GitHub Packages requires the owner's account as the npm scope. |
| Registry and visibility | GitHub Packages, linked to the public repository. The package is meant to be public, so any GitHub account can install it. |
| License | Proprietary (`UNLICENSED`), internal use only. Being able to install the package does not license it for outside use. |
| Publishing | A GitHub Actions workflow that a person runs from `main` with the version. It creates the matching git tag after publishing. |

A release bundles the BBL design, `configs/design-system.bbl.json`. The reference design stays the default for `pnpm package:build` and `pnpm package:verify`, because the verifier's consumer apps assert its exact colors and sizes and its upgrade and rollback fixtures derive from it. The packaging code is the same for both designs, so the release workflow adds a smaller check of the published archive: it installs it in an empty npm project, compares the bundled design with the BBL configuration, matches the requested version to the package version, and loads the token and schema entries.

The workflow first checks that the version matches `distribution/package.json` and that neither its tag nor the published version exists. It then reuses the CI workflow, so a release passes the same gates as `main`. The tag is a separate last job, so a failed tag can be retried without publishing again. The workflow publishes with its `GITHUB_TOKEN` and the `packages: write` permission, so no long-lived publishing token exists. A version with a prerelease suffix goes to the `next` dist-tag and leaves `latest` on the last stable version.

The first release is `1.5.0-rc.1`, because iOS and Android devices have not been verified, and `docs/releasing.md` asks for that evidence before a stable release.

## Amended 2026-12-14

The owner made the repository public on 2026-12-11 so a collaborator could join. A package published from a public repository's workflow inherits public visibility, so anyone can install it. The owner accepted this: the token values are already public in the repository, and the license stays proprietary (`UNLICENSED`), so the package is visible but not licensed for outside use. Confirm the visibility on the first published version: GitHub says that a package a workflow creates [inherits the repository's visibility](https://docs.github.com/en/packages/managing-github-packages-using-github-actions-workflows/publishing-and-installing-a-package-with-github-actions), but its npm page says that a first publish is [private by default](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry).

Publishing moved from a pushed tag to a manually run workflow in which the developer chooses the version ([#14](https://github.com/ThanawutPanthong/design-system/issues/14)). A pushed tag no longer publishes. See [ADR 0017](0017-design-catalog-and-figma-pull.md).
