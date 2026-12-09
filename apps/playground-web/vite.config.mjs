import { fileURLToPath } from 'node:url';
import InitColorSchemeScript from '@mui/material/InitColorSchemeScript';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [{
    name: 'arcade-first-paint',
    transformIndexHtml(html) {
      const script = renderToStaticMarkup(createElement(InitColorSchemeScript, {
        attribute: 'data-arcade-scheme',
        modeStorageKey: 'arcade-first-paint-mode',
      }));
      return html.replace('<body>', `<body>${script}`);
    },
  }],
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        retro: fileURLToPath(new URL('./retro.html', import.meta.url)),
        figma: fileURLToPath(new URL('./figma.html', import.meta.url)),
      },
    },
  },
});
