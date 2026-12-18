---
status: accepted
---

# The Design Catalog site lives on a gh-pages branch

[ADR 0017](0017-design-catalog-and-figma-pull.md) puts each Release's Design Catalog under `/v/<semver>/`, built once and never rebuilt, and each Figma pull request's preview under `/preview/pr-<n>/` until the pull request closes. On 2026-12-18 the owner chose how GitHub Pages serves them.

A GitHub Actions Pages deployment (`actions/deploy-pages`) replaces the whole site with each upload. Every deploy would then need every earlier Release folder, either rebuilt, which ADR 0017 rules out, or kept somewhere else. A branch already keeps them. GitHub Pages therefore publishes the root of the `gh-pages` branch, and each deploy is one commit that changes one folder, and for a Release also the index at `/`.

`scripts/publish-pages.mjs` makes those commits. It fetches only the latest `gh-pages` commit, replaces or removes the one folder in a temporary worktree and pushes without force. If the push fails because another run pushed first, it starts again from that commit, up to three times; any other push failure stops it. There is no shared concurrency group, because GitHub cancels a pending run when a newer one joins the group, which could drop a preview removal. It accepts `preview/pr-<n>`, which can be replaced and removed, and `v/<semver>`, which can only be added: deploying a Release that is already on the branch fails, also when a retry finds that another run added it. The first deploy starts the branch with `.nojekyll`, so GitHub Pages serves the files as they are instead of running Jekyll.

`figma-pull.yml` deploys the preview of a valid pull and removes it when the pull fails validation or the preview fails to build or deploy, so a designer never sees values the pull request no longer holds. `figma-preview-cleanup.yml` removes it when the Figma pull request closes or merges. It runs on `pull_request` and checks out main, so it never runs the pull request's code. It first used `pull_request_target`, but since 2026-12-02 GitHub blocks that event in public repositories unless an Actions event policy allows it ([changelog](https://github.blog/changelog/2026-11-02-pull_request_target-blocked-by-default-december-2)); the owner chose not to add such a policy. The preview's change page compares with main, like the pull request body.

The release workflow builds the catalog before `npm publish`, because a published version is permanent, and deploys it afterwards, so the site never lists a version that was not released ([#15](https://github.com/ThanawutPanthong/design-system/issues/15)). Each Release folder holds a `release.json` with its version, Design Version and date. The deploy rebuilds the index from those files in the same commit, so the index always matches the folders and a preview never changes it. The index is a static page with the list of Releases beside a frame that shows the latest stable Release, or the newest prerelease while there is no stable one.

The change page of a stable Release compares with the stable one before it, so it shows everything that upgrading changes. A prerelease, or the first stable Release, compares with the Release just before it.

`1.5.0-rc.1` was released before this existed. The owner chose to add its catalog by hand, once, built from its tag, so its values and code are the released ones.

Consequences: the branch history keeps every preview and grows by about 1.2 MB of uncompressed files per deploy; removing a preview does not shrink it. The values are public in the repository already. Anyone with write access can still push to `gh-pages` by hand.
