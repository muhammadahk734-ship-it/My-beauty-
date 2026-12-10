import { defineConfig } from 'vite';
import { resolve, relative } from 'node:path';
import { readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/**
 * Renders the page HTML from src/data/content.js at build time (and on every request in dev).
 * - `npm run dev`   → shows design-sample items marked `verified: false` (local preview)
 * - `npm run build` → removes every unverified item from the output
 */
function renderFromContent() {
  let server;
  let isBuild = false;
  return {
    name: 'hanicosell-render',
    configResolved(config) {
      isBuild = config.command === 'build';
    },
    configureServer(s) {
      server = s;
    },
    handleHotUpdate({ file, server: s }) {
      if (/src[\\/](data|templates|assets)[\\/]/.test(file)) s.ws.send({ type: 'full-reload' });
    },
    transformIndexHtml: {
      order: 'pre',
      async handler(html, ctx) {
        const mod = server
          ? await server.ssrLoadModule('/src/templates/render.js')
          : await import(pathToFileURL(resolve(import.meta.dirname, 'src/templates/render.js')).href);
        const page = relative(import.meta.dirname, ctx.filename).replace(/\\/g, '/');
        const { head, body } = await mod.render(page, { showUnverified: !isBuild });
        return html.replace('<!--head-->', head).replace('<!--app-->', body);
      },
    },
  };
}

const pageInputs = Object.fromEntries(
  readdirSync(resolve(import.meta.dirname, 'pages'))
    .filter((f) => f.endsWith('.html'))
    .map((f) => [`pages/${f.replace('.html', '')}`, resolve(import.meta.dirname, 'pages', f)]),
);

export default defineConfig({
  plugins: [renderFromContent()],
  build: {
    assetsInlineLimit: 0, // keep images as separate cacheable files
    rollupOptions: {
      input: { main: resolve(import.meta.dirname, 'index.html'), ...pageInputs },
    },
  },
});
