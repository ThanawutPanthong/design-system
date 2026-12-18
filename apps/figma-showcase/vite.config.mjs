import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

// `vite build --mode catalog` builds the public Design Catalog without Figma images. scripts/build-catalog.ts writes
// the change list since the previous Release to CATALOG_CHANGES_FILE, outside the app, because the app may not import
// scripts/ (it is not an Nx project, so the import would skip the boundary rules).
export default defineConfig(({ mode }) => {
  if (mode !== 'catalog') return {};
  const changes = process.env.CATALOG_CHANGES_FILE;
  if (!changes) throw new Error('Build the Design Catalog with pnpm catalog:build, which writes the change list.');
  return {
    resolve: {
      alias: {
        './figma-images': fileURLToPath(new URL('./no-figma-images.ts', import.meta.url)),
        './design-changes': changes,
      },
    },
  };
});
