#!/usr/bin/env node
// Generates the favicon set, the apple-touch icon, the Open Graph image and the
// press-kit icon PNGs from the real Icon Composer exports (WEBSITE.md §15, §17):
//
//   src/assets/icons/AppIcon-Default-1024.png   favicons, apple-touch icon, press icons
//   src/assets/icons/AppIcon-{appearance}-1024.png   the six press-kit appearances
//   src/assets/og-image.png                      public/og.png (1200 × 630, no version)
//
// Outputs are committed, so the script only writes files that are missing.
// Pass --force to regenerate everything (do this after replacing an icon).
//
// Usage: make generate-favicons   (also runs as prebuild / predev)
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { PRESS_ICON_APPEARANCES, PRESS_ICON_SIZES, pressAppearancePath, pressIconPath } from '../src/lib/press-kit.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ICONS = join(ROOT, 'src', 'assets', 'icons');
const SOURCE = join(ICONS, 'AppIcon-Default-1024.png');
const OG_SOURCE = join(ROOT, 'src', 'assets', 'og-image.png');
const PUBLIC = join(ROOT, 'public');
const force = process.argv.includes('--force');

/** Write `name` under public/ with `render`, unless it exists and --force is off. */
async function output(name, render) {
  const target = join(PUBLIC, name);
  if (!force && existsSync(target)) return;
  mkdirSync(dirname(target), { recursive: true });
  await render(target);
  console.log(`generate-favicons — wrote public/${name}`);
}

const png = (size, source = SOURCE) => (target) =>
  sharp(source).resize(size, size, { kernel: 'lanczos3' }).png({ compressionLevel: 9, palette: false }).toFile(target);

await output('favicon-32x32.png', png(32));
await output('favicon-16x16.png', png(16));

// An SVG favicon that wraps a 64 px render of the real icon, so browsers that prefer
// image/svg+xml get the same artwork (not the old placeholder drawing).
await output('favicon.svg', async (target) => {
  const data = (await sharp(SOURCE).resize(64, 64).png({ compressionLevel: 9 }).toBuffer()).toString('base64');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><image width="64" height="64" href="data:image/png;base64,${data}"/></svg>\n`;
  writeFileSync(target, svg);
});

// iOS masks the touch icon itself and paints transparent corners black, so flatten it.
await output('apple-touch-icon.png', (target) =>
  sharp(SOURCE).resize(180, 180).flatten({ background: '#FFFFFF' }).png({ compressionLevel: 9 }).toFile(target),
);

// Press-kit icon downloads (WEBSITE.md §15): the Default appearance at each size,
// plus the six Icon Composer appearances at 1024 px for the zip.
for (const size of PRESS_ICON_SIZES) {
  await output(pressIconPath(size).slice(1), png(size));
}
for (const appearance of PRESS_ICON_APPEARANCES) {
  await output(pressAppearancePath(appearance).slice(1), (target) =>
    sharp(join(ICONS, `AppIcon-${appearance.file}-1024.png`)).png({ compressionLevel: 9 }).toFile(target),
  );
}

await output('og.png', async (target) => copyFileSync(OG_SOURCE, target));
