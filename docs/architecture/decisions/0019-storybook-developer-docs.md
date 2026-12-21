---
status: accepted
---

# Storybook documents the Web components for developers

Developers who use the SDK had only Markdown guides. They want pages like the MUI documentation: live examples, code to copy, a props table and controls to try the props. On 2026-12-18 the owner approved Storybook for this, in a new app, `apps/storybook`. PROJECT_SPEC already lists Storybook as optional. Its controls replace the statement in [ADR 0017](0017-design-catalog-and-figma-pull.md) that an editable playground is out of scope; nothing a reader changes there is saved.

**Replaced on 2026-12-21 by [ADR 0020](0020-storybook-is-the-design-catalog.md):** Storybook does not replace the Design Catalog. The catalog shows designers every Token and Figma variant and what changed in a Release, and the Figma pull request and release workflows build it. Storybook shows developers how to use a component.

It covers Button, IconButton and TextField, the Material UI components with their own BBL recipe on Web. The others get only the theme's global values, so the pages link to the MUI documentation instead of repeating it. Native is not included, because a web page cannot show how a Native component behaves on a device.

Storybook 11 reads the props from the TypeScript types, so the options the generated augmentation adds, such as `size="xsmall"`, appear without writing them down. It cannot see the theme's `defaultProps`, so a story states each default that differs from MUI's.

The app uses the BBL configuration. `nx typecheck` and `nx build` first generate the reference theme, which does not have the BBL options, so the app has no `typecheck` or `build` target. `pnpm build:storybook` compiles the BBL theme, type-checks the stories and builds the site. CI runs it through `pnpm test:storybook`, which then checks a few BBL styles on the built stories in Chromium. Storybook's usage telemetry is turned off in both scripts.

Consequences: Storybook is one more set of development dependencies to update. It is not in the published package. The site is not deployed yet; that needs its own decision.
