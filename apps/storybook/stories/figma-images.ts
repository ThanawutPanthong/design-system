/// <reference types="vite/client" />
// Saved by pnpm fetch:figma and not committed. .storybook/main.ts swaps this file for no-figma-images.ts in every
// static build, so a published site never has a Figma image.
const files = import.meta.glob<string>('../node_modules/@ds/tokens/figma/images/*.png', { eager: true, query: '?url', import: 'default' });

export const figmaImages: ReadonlyMap<string, string> | undefined = new Map(
  Object.entries(files).map(([path, url]) => [path.split('/').pop()?.replace('.png', '').replace('-', ':') ?? '', url]),
);
