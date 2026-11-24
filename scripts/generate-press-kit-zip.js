#!/usr/bin/env node
// Publishes the press downloads and builds public/downloads/stewed-press-kit.zip
// (WEBSITE.md §15), adapted from atleast.app's. Runs as prebuild / predev.
//
// 1. Copies every file in pressFiles() (src/lib/press-kit.js) from src/assets/app/
//    to public/press/ at the same relative path. src/assets/app/ is a hand copy of
//    brightdigit/Stewed's Marketing/Web/ (`make web-assets`), names unchanged.
//    public/press/ is gitignored and rebuilt every build.
// 2. Zips README.txt (fact sheet, descriptions, contact; text shared with /press
//    through src/lib/press-kit.js), app-icon/ and screenshots/ from public/press/.
//
// Usage: npm run generate:press-kit

import { ZipArchive } from 'archiver';
import { copyFileSync, createWriteStream, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPressReadme, pressFiles, readBooleanConst, readStringConst } from '../src/lib/press-kit.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = join(ROOT, 'public');
const APP_ASSETS = join(ROOT, 'src', 'assets', 'app');
const PRESS = join(PUBLIC, 'press');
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
  const files = pressFiles();
  const missing = files.filter((file) => !existsSync(join(APP_ASSETS, file)));
  if (missing.length) throw new Error(`missing in src/assets/app/: ${missing.join(', ')}`);
  rmSync(PRESS, { recursive: true, force: true });
  for (const file of files) {
    mkdirSync(dirname(join(PRESS, file)), { recursive: true });
    copyFileSync(join(APP_ASSETS, file), join(PRESS, file));
  }
  console.log(`generate-press-kit-zip — published ${files.length} files to public/press/`);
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
  archive.directory(join(PRESS, 'app-icon'), 'app-icon', filter);
  archive.directory(join(PRESS, 'screenshots'), 'screenshots', filter);
  await archive.finalize();
  await done;

  console.log(`generate-press-kit-zip — wrote public/downloads/stewed-press-kit.zip (${archive.pointer()} bytes)`);
} catch (error) {
  console.error('generate-press-kit-zip — failed:', error);
  process.exit(1);
}
