#!/usr/bin/env node
// Internal link checker for the built site (WEBSITE.md §20.3), adapted from
// atleast.app's.
//
// - Walks dist/**/*.html and checks every root-relative href/src resolves to a
//   file in dist/, and every #fragment (same-page or on another page) matches an
//   id in the target page.
// - Checks every APP_HELP_URLS path (read from src/config.ts), with its fragment.
//   The app hard-codes these, so they can never be allow-listed.
// - Once src/pages/appcast.xml.ts exists, checks dist/appcast.xml exists and
//   every /releases/<tag>/ page it links to exists.
// - Once src/pages/llms.txt.ts (or public/llms.txt) exists, checks dist/llms.txt
//   exists and every internal link (with fragment) in it resolves in dist/.
// - Checks every REQUIRED_FILES build output exists in dist/ (press-kit zip).
// - scripts/check-links.allow lists temporary exceptions (one path per line; a
//   trailing `*` makes it a prefix, e.g. /releases/v*).
//
// Usage: make check-links  (after make build)

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  allowMatcher,
  fragmentOf,
  idsIn,
  internalPathOf,
  linkKind,
  linksIn,
  markdownLinksIn,
  normalizePath,
  readStringArray,
} from './lib/site-checks.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const ALLOW_FILE = join(ROOT, 'scripts', 'check-links.allow');
const CONFIG = join(ROOT, 'src', 'config.ts');
const SITE_URL = 'https://stewed.app';

if (!existsSync(DIST)) {
  console.error('check-links — dist/ not found. Run `make build` first.');
  process.exit(1);
}

/** Recursively collect every .html file under dir. */
function htmlFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...htmlFiles(full));
    else if (name.endsWith('.html')) out.push(full);
  }
  return out;
}

/** The file in dist/ that serves this internal path, or null. */
function fileFor(path) {
  const relative = path === '/' ? '' : path.replace(/^\//, '');
  let decoded;
  try {
    decoded = decodeURIComponent(relative);
  } catch {
    decoded = relative;
  }
  const target = resolve(DIST, decoded);
  if (target !== DIST && !target.startsWith(DIST + sep)) return null;
  if (existsSync(target) && statSync(target).isFile()) return target;
  const index = join(target, 'index.html');
  return existsSync(index) ? index : null;
}

const idCache = new Map();
function idsOf(file) {
  if (!idCache.has(file)) idCache.set(file, idsIn(readFileSync(file, 'utf8')));
  return idCache.get(file);
}

/** Problem with an internal link, or null if it resolves. */
function problemWith(path, fragment) {
  const file = fileFor(path);
  if (!file) return 'no page';
  if (fragment && file.endsWith('.html') && !idsOf(file).has(fragment)) return `no element with id="${fragment}"`;
  return null;
}

const appHelpUrls = readStringArray(readFileSync(CONFIG, 'utf8'), 'APP_HELP_URLS');
const appHelpPaths = new Set(appHelpUrls.map(normalizePath));

const allowEntries = [];
if (existsSync(ALLOW_FILE)) {
  for (const line of readFileSync(ALLOW_FILE, 'utf8').split('\n')) {
    const entry = line.replace(/#.*$/, '').trim();
    if (entry) allowEntries.push(entry);
  }
}
const isAllowed = allowMatcher(allowEntries);

const failures = [];
for (const path of appHelpPaths) {
  if (isAllowed(path)) {
    failures.push(`${path} is an app help URL (APP_HELP_URLS) and can't be allow-listed in scripts/check-links.allow`);
  }
}

// 1. Every internal href/src in every page.
const broken = new Map(); // "target — problem" -> Set of source pages
for (const file of htmlFiles(DIST)) {
  const html = readFileSync(file, 'utf8');
  const source = '/' + file.slice(DIST.length + 1).split(sep).join('/');
  for (const { value } of linksIn(html)) {
    const kind = linkKind(value);
    if (!kind) continue;
    let target;
    let problem;
    if (kind === 'same-page') {
      const fragment = fragmentOf(value);
      target = `${source}${value}`;
      problem = idsOf(file).has(fragment) ? null : `no element with id="${fragment}"`;
    } else {
      const path = normalizePath(value);
      if (isAllowed(path)) continue;
      target = value;
      problem = problemWith(path, fragmentOf(value));
    }
    if (!problem) continue;
    const key = `${target} — ${problem}`;
    if (!broken.has(key)) broken.set(key, new Set());
    broken.get(key).add(source);
  }
}
for (const [key, sources] of [...broken].sort()) {
  failures.push(`${key}\n      from ${[...sources].sort().join('\n      from ')}`);
}

// 2. The app's hard-coded help URLs (WEBSITE.md §9.1).
for (const url of appHelpUrls) {
  const problem = problemWith(normalizePath(url), fragmentOf(url));
  if (problem) failures.push(`${url} — ${problem} (app help URL from APP_HELP_URLS; it must never 404)`);
}

// Build outputs that must exist even if no page links to them yet.
const REQUIRED_FILES = [
  '/downloads/stewed-press-kit.zip', // scripts/generate-press-kit-zip.js (prebuild), WEBSITE.md §15
];
for (const path of REQUIRED_FILES) {
  if (!fileFor(path)) failures.push(`${path} — not in dist/ (required build output)`);
}

// 3. The appcast and its release-notes pages, once the endpoint exists (issue #2).
if (existsSync(join(ROOT, 'src', 'pages', 'appcast.xml.ts'))) {
  const appcast = join(DIST, 'appcast.xml');
  if (!existsSync(appcast)) {
    failures.push('/appcast.xml — not in dist/ (src/pages/appcast.xml.ts exists)');
  } else {
    const xml = readFileSync(appcast, 'utf8');
    for (const match of xml.matchAll(/<sparkle:releaseNotesLink>([^<]*)<\/sparkle:releaseNotesLink>/g)) {
      const url = match[1].trim();
      const path = url.startsWith(SITE_URL) ? url.slice(SITE_URL.length) || '/' : null;
      if (path === null) {
        failures.push(`${url} — releaseNotesLink in /appcast.xml isn't on ${SITE_URL}`);
        continue;
      }
      if (isAllowed(path)) continue;
      const problem = problemWith(normalizePath(path), null);
      if (problem) failures.push(`${url} — ${problem} (linked from /appcast.xml)`);
    }
  }
}

// 4. /llms.txt and every internal link (including fragments) inside it.
if (existsSync(join(ROOT, 'src', 'pages', 'llms.txt.ts')) || existsSync(join(ROOT, 'public', 'llms.txt'))) {
  const llms = join(DIST, 'llms.txt');
  if (!existsSync(llms)) {
    failures.push('/llms.txt — not in dist/ (llms.txt source exists)');
  } else {
    const markdown = readFileSync(llms, 'utf8');
    let checked = 0;
    for (const url of markdownLinksIn(markdown)) {
      const path = internalPathOf(url, SITE_URL);
      if (path === null) continue;
      checked += 1;
      const normalized = normalizePath(path);
      if (isAllowed(normalized)) continue;
      const problem = problemWith(normalized, fragmentOf(path));
      if (problem) failures.push(`${url} — ${problem} (linked from /llms.txt)`);
    }
    if (checked === 0) {
      failures.push('/llms.txt — contains no internal links');
    }
  }
}

if (failures.length > 0) {
  console.error(`check-links — ${failures.length} problem(s):\n`);
  for (const failure of failures) console.error(`  ${failure}`);
  console.error(
    '\nFix the link. A page coming in a later PR can go in scripts/check-links.allow; app help URLs never can.',
  );
  process.exit(1);
}

console.log(
  `check-links — all internal links resolve, and all ${appHelpUrls.length} app help URLs (with fragments) exist.`,
);
