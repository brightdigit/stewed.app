#!/usr/bin/env node
// Validates the JSON-LD in the built site (WEBSITE.md §17). The rules live in
// scripts/lib/validate-schema.js (pure, unit-tested); this script only reads dist/.
//
// Every <script type="application/ld+json"> in dist/**/*.html must parse (one
// object, an array, or an @graph). Each entity must have @context
// https://schema.org, a known @type, and that type's required fields, with nested
// checks (Offer, Organization/Person, ListItem, Question/Answer, HowToStep),
// strict ISO dates and absolute URLs. Pages in EXPECTED_TYPES must be built and
// carry their types; so must every help article (TechArticle + BreadcrumbList).
//
// Usage: make check-schema  (after make build)

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateSitePages } from './lib/validate-schema.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = process.argv[2] ? resolve(process.argv[2]) : join(ROOT, 'dist');

if (!existsSync(DIST)) {
  console.error('check:schema — dist/ not found. Run `make build` first.');
  process.exit(1);
}

/** Every .html file under dir, sorted. */
function htmlFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...htmlFiles(full));
    else if (name.endsWith('.html')) out.push(full);
  }
  return out;
}

const pages = htmlFiles(DIST).map((file) => ({
  source: '/' + file.slice(DIST.length + 1).split(sep).join('/'),
  html: readFileSync(file, 'utf8'),
}));

const result = validateSitePages(pages);

if (result.problems.length > 0) {
  console.error(`check:schema — ${result.problems.length} problem(s):\n`);
  for (const problem of result.problems) console.error(`  ${problem}`);
  process.exit(1);
}

const summary = Object.entries(result.typeCounts)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([type, count]) => `${count} ${type}`)
  .join(', ');

console.log(
  `check:schema — ${result.blocks} block(s), ${result.entities} entities across ${result.pagesWithSchema}/${result.pagesScanned} page(s) valid (${summary}).`,
);
