// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
// @ts-expect-error astro-agentation ships JS without .d.ts declarations
import agentation from 'astro-agentation';

// https://astro.build/config
export default defineConfig({
  site: 'https://stewed.app',
  // Directory output: /help/icloud is dist/help/icloud/index.html. GitHub Pages answers
  // /help/icloud with a 301 to /help/icloud/, so the app's slash-less URLs keep working.
  // Keep stylesheets external (`inlineStylesheets: 'never'`) so MDX-imported component
  // CSS loads via `'self'` rather than unhashed inline `<style>` blocks under CSP.
  build: { format: 'directory', inlineStylesheets: 'never' },
  // Astro 7 defaults compressHTML to 'jsx', which strips whitespace between inline
  // elements in prose. `true` keeps the whitespace-safe minification (as atleast.app).
  compressHTML: true,
  // Emit a <meta http-equiv="content-security-policy"> tag with SHA-256 hashes for
  // Astro's inlined scripts and styles (one site-wide list, not per page; directives
  // are registered in BaseHead.astro via src/lib/csp.ts). A meta CSP can't carry
  // frame-ancestors or report-uri, and GitHub Pages can't send headers, so there is
  // no clickjacking header. `make check-csp` checks the built pages.
  security: { csp: true },
  integrations: [
    mdx(),
    sitemap({
      // Machine-readable and per-release notes pages aren't for search.
      filter: (page) => !page.includes('/releases/v') && !/\/404\/?$/.test(page),
    }),
    agentation(),
  ],
  vite: { plugins: [tailwindcss()] },
});
