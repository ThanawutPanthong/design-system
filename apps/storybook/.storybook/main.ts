import { fileURLToPath } from 'node:url';
import { defineMain } from '@storybook/react-vite/node';
import { mergeConfig } from 'vite';

export default defineMain({
  framework: '@storybook/react-vite',
  stories: ['../stories/**/*.mdx', '../stories/**/*.stories.tsx'],
  addons: ['@storybook/addon-docs'],
  // project.json holds usage statistics that the published site does not need.
  core: { disableProjectJson: true },
  storySorts: [{ order: ['Getting started', 'Tokens', 'Components', 'Figma variants', 'Changes'] }],
  viteFinal: (config, { configType }) => {
    const alias: Record<string, string> = {};
    // A static build may be published, so it never bundles a Figma image.
    if (configType === 'PRODUCTION') alias['./figma-images'] = fileURLToPath(new URL('../stories/no-figma-images.ts', import.meta.url));
    if (process.env.CATALOG_CHANGES_FILE) alias['./design-changes'] = process.env.CATALOG_CHANGES_FILE;
    return mergeConfig(config, { resolve: { alias } });
  },
});
