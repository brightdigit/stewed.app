#!/usr/bin/env node
// Builds public/downloads/stewed-press-kit.zip (WEBSITE.md §15), adapted from
// atleast.app's. Runs as prebuild / predev after generate-favicons.js, which
// renders the press icons. The zip is gitignored and rebuilt every build.
//
// Contents: README.txt (fact sheet, descriptions, contact; text shared with
// /press through src/lib/press-kit.js), icons/ and screenshots/ from public/press/.
//
// Usage: npm run generate:press-kit

import { ZipArchive } from 'archiver';
import { createWriteStream, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPressReadme, readBooleanConst, readStringConst } from '../src/lib/press-kit.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = join(ROOT, 'public');
const OUTPUT_DIR = join(PUBLIC, 'downloads');
const OUTPUT = join(OUTPUT_DIR, 'stewed-press-kit.zip');

const config = readFileSync(join(ROOT, 'src', 'config.ts'), 'utf8');
const readme = buildPressReadme({
  appName: readStringConst(config, 'APP_NAME'),
  companyName: readStringConst(config, 'COMPANY_NAME'),
  minMacOS: readStringConst(config, 'MIN_MACOS'),
  siteUrl: readStringConst(config, 'SITE_URL'),
  supportEmail: readStringConst(config, 'SUPPORT_EMAIL'),
  repoPublic: readBooleanConst(config, 'REPO_PUBLIC'),
  appRepoUrl: readStringConst(config, 'APP_REPO_URL'),
});

// Skip dotfiles (.DS_Store) and anything that isn't a PNG.
const filter = (entry) => (basename(entry.name).startsWith('.') || !entry.name.endsWith('.png') ? false : entry);

try {
  for (const dir of ['icons', 'screenshots']) {
    if (!existsSync(join(PUBLIC, 'press', dir))) throw new Error(`public/press/${dir}/ is missing`);
  }
  mkdirSync(OUTPUT_DIR, { recursive: true });

  const output = createWriteStream(OUTPUT);
  const archive = new ZipArchive({ zlib: { level: 9 } });
  const done = new Promise((resolvePromise, reject) => {
    output.on('close', resolvePromise);
    output.on('error', reject);
    archive.on('error', reject);
    archive.on('warning', reject);
  });

  archive.pipe(output);
  // A fixed date keeps README.txt's entry stable between builds.
  archive.append(readme, { name: 'README.txt', date: new Date('2026-01-01T00:00:00Z') });
  archive.directory(join(PUBLIC, 'press', 'icons'), 'icons', filter);
  archive.directory(join(PUBLIC, 'press', 'screenshots'), 'screenshots', filter);
  await archive.finalize();
  await done;

  console.log(`generate-press-kit-zip — wrote public/downloads/stewed-press-kit.zip (${archive.pointer()} bytes)`);
} catch (error) {
  console.error('generate-press-kit-zip — failed:', error);
  process.exit(1);
}
