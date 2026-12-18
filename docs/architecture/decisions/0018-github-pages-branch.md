---
status: accepted
---

# The Design Catalog site lives on a gh-pages branch

[ADR 0017](0017-design-catalog-and-figma-pull.md) puts each Release's Design Catalog under `/v/<semver>/`, built once and never rebuilt, and each Figma pull request's preview under `/preview/pr-<n>/` until the pull request closes. On 2026-12-18 the owner chose how GitHub Pages serves them.

A GitHub Actions Pages deployment (`actions/deploy-pages`) replaces the whole site with each upload. Every deploy would then need every earlier Release folder, either rebuilt, which ADR 0017 rules out, or kept somewhere else. A branch already keeps them. GitHub Pages therefore publishes the root of the `gh-pages` branch, and each deploy is one commit that changes one folder.

`scripts/publish-pages.mjs` makes those commits. It fetches only the latest `gh-pages` commit, replaces or removes the one folder in a temporary worktree and pushes without force. If the push fails because another run pushed first, it starts again from that commit, up to three times; any other push failure stops it. There is no shared concurrency group, because GitHub cancels a pending run when a newer one joins the group, which could drop a preview removal. It accepts only `preview/pr-<n>` for now, so a mistake cannot touch `/` or a Release; the release workflow ([#15](https://github.com/ThanawutPanthong/design-system/issues/15)) adds `v/<semver>`, which must fail instead of overwriting. The first deploy starts the branch with `.nojekyll`, so GitHub Pages serves the files as they are instead of running Jekyll.

`figma-pull.yml` deploys the preview of a valid pull and removes it when the pull fails validation or the preview fails to build or deploy, so a designer never sees values the pull request no longer holds. `figma-preview-cleanup.yml` removes it when the Figma pull request closes or merges. It runs on `pull_request_target`, because a `pull_request` run for a pull request opened with `GITHUB_TOKEN` may wait for an approval that is no longer offered once the pull request closes; it checks out main and never runs the pull request's code. The preview's change page compares with main, like the pull request body.

Consequences: the branch history keeps every preview and grows by about 1.2 MB of uncompressed files per deploy; removing a preview does not shrink it. The values are public in the repository already. Anyone with write access can still push to `gh-pages` by hand.
