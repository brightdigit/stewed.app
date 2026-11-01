#!/usr/bin/env node
// Generates the favicon set, app-icon PNGs and the placeholder OG image from
// src/assets/app-icon.svg (WEBSITE.md §3.1, §17).
//
// Outputs are committed, so the script only writes files that are missing.
// Pass --force to regenerate everything (do this after replacing the icon).
//
// Usage: make generate-favicons   (also runs as prebuild / predev)

import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = join(ROOT, 'src', 'assets', 'app-icon.svg');
const PUBLIC = join(ROOT, 'public');
const force = process.argv.includes('--force');

const svg = readFileSync(SOURCE);

/** Write `name` under public/ with `render`, unless it exists and --force is off. */
async function output(name, render) {
  const target = join(PUBLIC, name);
  if (!force && existsSync(target)) return;
  mkdirSync(dirname(target), { recursive: true });
  await render(target);
  console.log(`generate-favicons — wrote public/${name}`);
}

const png = (size) => (target) =>
  sharp(svg, { density: 300 }).resize(size, size).png({ compressionLevel: 9 }).toFile(target);

await output('favicon.svg', async (target) => copyFileSync(SOURCE, target));
await output('favicon-32x32.png', png(32));
await output('apple-touch-icon.png', png(180));
for (const size of [64, 128, 256, 512]) {
  await output(`app-icon-${size}.png`, png(size));
}

// Press-kit icon downloads (WEBSITE.md §15): placeholders until the real-assets issue.
for (const size of [1024, 512, 128]) {
  await output(`press/icons/stewed-icon-${size}.png`, png(size));
}

// Placeholder Open Graph image (1200 × 630): the blueprint gradient and grid,
// the icon, and the name. Replaced in the real-assets issue.
await output('og.png', async (target) => {
  const width = 1200;
  const height = 630;
  const minor = [];
  for (let x = 0; x <= width; x += 32) {
    minor.push(`<line x1="${x}" y1="0" x2="${x}" y2="${height}" stroke-opacity="${x % 160 === 0 ? 0.16 : 0.07}"/>`);
  }
  for (let y = 0; y <= height; y += 32) {
    minor.push(`<line x1="0" y1="${y}" x2="${width}" y2="${y}" stroke-opacity="${y % 160 === 0 ? 0.16 : 0.07}"/>`);
  }
  const background = Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <defs>
        <linearGradient id="bp" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#2468B8"/><stop offset="1" stop-color="#164784"/>
        </linearGradient>
      </defs>
      <rect width="${width}" height="${height}" fill="url(#bp)"/>
      <g stroke="#EAF2FF" stroke-width="1">${minor.join('')}</g>
      <text x="600" y="470" text-anchor="middle" fill="#FFFFFF"
        font-family="-apple-system, 'SF Pro Display', 'Helvetica Neue', Arial, sans-serif"
        font-size="84" font-weight="700" letter-spacing="-2">Stewed</text>
      <text x="600" y="540" text-anchor="middle" fill="#EAF2FF"
        font-family="-apple-system, 'SF Pro Text', 'Helvetica Neue', Arial, sans-serif"
        font-size="34" font-weight="500">Safely delete old beta simulator runtimes.</text>
    </svg>`);
  const icon = await sharp(svg, { density: 300 }).resize(280, 280).png().toBuffer();
  await sharp(background)
    .composite([{ input: icon, top: 70, left: 460 }])
    .png({ compressionLevel: 9 })
    .toFile(target);
});
