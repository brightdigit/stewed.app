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
  build: { format: 'directory' },
  // Astro 7 defaults compressHTML to 'jsx', which strips whitespace between inline
  // elements in prose. `true` keeps the whitespace-safe minification (as atleast.app).
  compressHTML: true,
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
