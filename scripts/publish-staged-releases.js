#!/usr/bin/env node
// Publishes the draft GitHub Releases that src/data/releases.json now lists
// (WEBSITE.md §21, R21.3). Stewed's release CI stages each build as a draft
// Release plus a releases.json PR; merging the PR publishes it. This runs on
// main only, in .github/workflows/deploy.yml, after the build passes and before
// Pages deploys, so the appcast never points at a draft's assets.
//
// Needs the gh CLI and GH_TOKEN with contents: write on this repo. Fails, and
// so stops the deploy, if an entry has no Release at all.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stagedReleasesToPublish } from './lib/staged-releases.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const releasesPath = join(ROOT, 'src', 'data', 'releases.json');
const repo = process.env.GITHUB_REPOSITORY ?? 'brightdigit/stewed.app';

const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8' });

const githubReleases = JSON.parse(
  gh('api', `repos/${repo}/releases?per_page=100`, '--paginate', '--slurp'),
).flat();

const { publish, problems } = stagedReleasesToPublish(
  existsSync(releasesPath) ? readFileSync(releasesPath, 'utf8') : null,
  githubReleases,
);

if (problems.length > 0) {
  console.error('publish-staged-releases — not publishing:\n');
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}

for (const { id, tag } of publish) {
  gh('api', '-X', 'PATCH', `repos/${repo}/releases/${id}`, '-F', 'draft=false');
  console.log(`publish-staged-releases — published ${tag}.`);
}
if (publish.length === 0) console.log('publish-staged-releases — no staged Releases to publish.');
