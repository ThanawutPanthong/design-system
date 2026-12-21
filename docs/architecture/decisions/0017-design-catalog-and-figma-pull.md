---
status: accepted
---

# Design Catalog, Design Version and the Figma pull request

On 2026-12-14 the owner chose a staged path instead of a design system portal with a database. Designers, PMs and QA need to see each Release, and Figma changes need a reviewed route into the repository. Git already stores immutable, reviewed versions, so it stays the store. A database, a portal, several projects and an editable playground remain out of scope.

## Design Catalog

**Replaced on 2026-12-21 by [ADR 0020](0020-storybook-is-the-design-catalog.md):** Storybook now builds the catalog, and `pnpm dev:storybook` replaces `pnpm dev:figma`. The rest of this section still applies.

The Design Catalog grows from `apps/figma-showcase`. It shows the tokens in Light and Dark, every component variant and state rendered by the Web SDK with notes on Native differences, and a generated list of what changed since the previous Release. The release workflow builds the catalog of a Release once and stores it under `/v/<semver>/`. Nothing rebuilds it later, because a rebuild would show later Figma values and code. The index groups Releases by Design Version and labels prereleases.

The catalog is public on GitHub Pages although the license is internal use only. The repository is public under a personal account, so private Pages, Release assets and Actions artifacts are not available, and the token values are already public in the repository. The catalog leaves out Figma images and the BBL Sans font files, and says that text may differ from Figma. Designers compare against Figma images locally with `pnpm dev:figma`.

## Design Version

A Design Version is a counter agreed with designers. It increases by one when a Figma pull request merges. It is separate from the semver Release number, because a designer's "version 2" can be a compatible change that semver numbers 1.6.0. A code-only Release keeps the current Design Version. The counter lives in a file in `packages/figma-tokens`, so the Universal JSON schema and the public API do not change.

## Figma pull request

A developer runs a manual workflow. It fetches from Figma, converts and builds, and opens or updates the single Figma pull request. It opens nothing when no value changed. The body lists the changes, and a preview of the catalog is published under `/preview/pr-<n>/` until the pull request closes. If validation fails, the pull request opens as a draft with failing checks and the report, so the designer sees what to fix in Figma. A designer approves the preview and a developer approves the diff and checks.

This is not the automatic Figma synchronization that the specification excludes: a person starts each pull and two people review it. The workflow holds a `FIGMA_TOKEN` secret, which changes the statement in [ADR 0014](0014-figma-component-check.md) that CI has no Figma token. For now it is the owner's personal token. The workflow checks it first and fails with renewal instructions when it has expired.
