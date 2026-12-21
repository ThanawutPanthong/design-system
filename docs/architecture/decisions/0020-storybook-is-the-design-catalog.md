---
status: accepted
---

# Storybook becomes the Design Catalog

[ADR 0019](0019-storybook-developer-docs.md) kept Storybook, for developers, beside the Design Catalog, for designers, PMs and QA. On 2026-12-21 the owner chose one documentation site for everyone. Storybook takes over the catalog's pages, and `apps/figma-showcase` goes away. This replaces the statement in ADR 0019 that Storybook does not replace the Design Catalog.

Storybook only shows results. `packages/figma-tokens` still pulls and converts the Figma values, `scripts/` still computes the change list, and the workflows still own Release numbers and deployment. The Tokens page reads the compiled Web theme, so no story repeats a value.

The work has three steps, so the published catalog keeps working:

1. Storybook gets the Tokens, Figma variants and Changes pages. The catalog and the workflows do not change.
2. The Release and Figma preview builds use Storybook. Each Release keeps its own folder under `/v/<semver>/`, and the published folders stay as they are ([ADR 0018](0018-github-pages-branch.md)). The link in the Figma pull request opens the Changes page. The glossary entry of the Design Catalog then also names developers.
3. `apps/figma-showcase` is removed.

The three pages are stories, not MDX, so the Light and Dark switch works on them. They hide the addon panel, which has nothing for a reader. A static build never has the Figma images; only `pnpm dev:storybook` shows them.

The app takes the `layer:app-figma` tag, because it now reads the Figma snapshot. The SDK still must not.

Consequences: Until step 3, `showcase.ts` exists in both apps, and a test keeps the copies equal. A built Storybook is about 7.4 MB, against 1.1 MB for the catalog, so `gh-pages` will grow faster from step 2 on. Storybook ships its own interface font, Nunito Sans, so the check for font files must allow those files and nothing else.
