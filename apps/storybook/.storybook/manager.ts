import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming/create';

// These stories are pages to read, so they get the height of the empty addon panel.
const PAGES = /^(tokens|figma-variants|changes)--/;
// Set by scripts/build-catalog.ts, e.g. "Release 1.2.0 · Design Version 3".
const label = process.env.STORYBOOK_CATALOG_LABEL ?? 'Local build';

addons.setConfig({
  theme: create({ base: 'light', brandTitle: `<span>BBL Design Catalog<br><small>${label}</small></span>` }),
  // Roots always come after the pages, which would break the order from storySorts in main.ts.
  sidebar: { showRoots: false },
  layoutCustomisations: {
    showPanel: ({ storyId }, defaultValue) => (PAGES.test(storyId) ? false : defaultValue),
  },
});
