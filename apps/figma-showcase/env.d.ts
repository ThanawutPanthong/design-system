/// <reference types="vite/client" />

interface ImportMetaEnv {
  // Set by scripts/build-catalog.ts, e.g. "Release 1.2.0" or "Preview pr-3". Unset in pnpm dev:figma.
  readonly VITE_CATALOG_VERSION?: string;
  readonly VITE_CATALOG_KIND?: 'release' | 'preview';
  readonly VITE_DESIGN_VERSION?: string;
}
