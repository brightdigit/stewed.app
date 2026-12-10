#!/usr/bin/env node
// Checks every built page against its own Content-Security-Policy meta tag
// (WEBSITE.md §17), so a new form target or an unhashed inline script fails CI
// instead of silently breaking in the browser.
//
// For each dist/**/*.html: exactly one CSP <meta>; every <form action> (and
// formaction) is allowed by form-action; every executable inline <script> (not
// application/ld+json) has its sha256 in script-src, and external scripts come
// from allowed origins; every inline <style> is hashed in style-src; no inline
// event handlers or javascript: URLs. Rules live in scripts/lib/csp-check.js.
//
// Usage: make check-csp  (after make build)

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cspProblems } from './lib/csp-check.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');

// SITE_URL from src/config.ts is 'self' for the built pages.
const configText = readFileSync(join(ROOT, 'src', 'config.ts'), 'utf8');
const siteMatch = /export const SITE_URL = '([^']+)'/.exec(configText);
if (!siteMatch) {
  console.error('check:csp — could not read SITE_URL from src/config.ts.');
  process.exit(1);
}
const siteOrigin = new URL(siteMatch[1]).origin;

if (!existsSync(DIST)) {
  console.error('check:csp — dist/ not found. Run `make build` first.');
  process.exit(1);
}

function htmlFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...htmlFiles(full));
    else if (name.endsWith('.html')) out.push(full);
  }
  return out;
}

const files = htmlFiles(DIST);
const errors = [];
for (const file of files) {
  const page = '/' + file.slice(DIST.length + 1);
  errors.push(...cspProblems(readFileSync(file, 'utf8'), { page, siteOrigin }));
}

if (errors.length > 0) {
  console.error(`check:csp — ${errors.length} problem(s):\n`);
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}
console.log(`check:csp — ${files.length} page(s) allowed by their CSP.`);
