import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

// `vite build --mode catalog` builds the public Design Catalog without Figma images.
export default defineConfig(({ mode }) => ({
  resolve: mode === 'catalog'
    ? { alias: { './figma-images': fileURLToPath(new URL('./no-figma-images.ts', import.meta.url)) } }
    : {},
}));
