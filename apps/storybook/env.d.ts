/// <reference types="vite/client" />

interface ImportMetaEnv {
  // Set by scripts/build-catalog.ts. Unset in pnpm dev:storybook and pnpm build:storybook.
  readonly STORYBOOK_CATALOG_KIND?: 'release' | 'preview';
}
