import { addons } from 'storybook/manager-api';

// These stories are pages to read, so they get the height of the empty addon panel.
const PAGES = /^(tokens|figma-variants|changes)--/;

addons.setConfig({
  // Roots always come after the pages, which would break the order from storySorts in main.ts.
  sidebar: { showRoots: false },
  layoutCustomisations: {
    showPanel: ({ storyId }, defaultValue) => (PAGES.test(storyId) ? false : defaultValue),
  },
});
