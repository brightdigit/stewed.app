#!/usr/bin/env node
// Deploy guard (WEBSITE.md R4.2, §20.3): placeholder release data never reaches
// stewed.app. With real data, fails while the sample host is still in DOWNLOAD_HOSTS
// (src/config.ts) or src/data/releases.json. With sample data (`"sample": true`, before
// the first real release, #26), the deploy build hides it (HIDE_SAMPLE_RELEASES=1) and
// the site ships in the comingSoon state, so this checks the built dist/ instead: no
// sample host, no sample release pages, an empty appcast.
//
// Runs on main only, after the build, in .github/workflows/deploy.yml.
// Locally: make check-deploy (builds with HIDE_SAMPLE_RELEASES=1 first).

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deployProblems } from './lib/site-checks.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const releasesPath = join(ROOT, 'src', 'data', 'releases.json');
const TEXT = new Set(['.html', '.xml', '.json', '.js', '.mjs', '.css', '.txt', '.svg', '.webmanifest']);

function* textFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* textFiles(path);
    else if (TEXT.has(extname(entry.name))) {
      yield { path: relative(DIST, path).split(sep).join('/'), text: readFileSync(path, 'utf8') };
    }
  }
}

const releasesJson = existsSync(releasesPath) ? readFileSync(releasesPath, 'utf8') : null;
const problems = deployProblems({
  configSource: readFileSync(join(ROOT, 'src', 'config.ts'), 'utf8'),
  releasesJson,
  distFiles: existsSync(DIST) ? [...textFiles(DIST)] : null,
});

if (problems.length > 0) {
  console.error('check-deploy-ready — not ready to deploy:\n');
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}

const sample = releasesJson !== null && JSON.parse(releasesJson).sample === true;
console.log(
  sample
    ? 'check-deploy-ready — pre-launch: sample release data is hidden from dist/ (comingSoon state).'
    : 'check-deploy-ready — no placeholder release data or download hosts.',
);
