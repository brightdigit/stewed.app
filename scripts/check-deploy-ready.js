#!/usr/bin/env node
// Deploy guard (WEBSITE.md R4.2, §20.3). Fails when placeholder data would reach
// stewed.app: `"sample": true` (or the sample host) in src/data/releases.json, or
// the sample host still in DOWNLOAD_HOSTS in src/config.ts. Passes the
// releases.json half while that file doesn't exist yet (issue #2 adds it).
//
// Runs on main only, in .github/workflows/deploy.yml. Locally: make check-deploy.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deployProblems } from './lib/site-checks.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const releasesPath = join(ROOT, 'src', 'data', 'releases.json');

const problems = deployProblems({
  configSource: readFileSync(join(ROOT, 'src', 'config.ts'), 'utf8'),
  releasesJson: existsSync(releasesPath) ? readFileSync(releasesPath, 'utf8') : null,
});

if (problems.length > 0) {
  console.error('check-deploy-ready — not ready to deploy:\n');
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}

console.log('check-deploy-ready — no placeholder release data or download hosts.');
