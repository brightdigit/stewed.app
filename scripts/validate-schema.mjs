#!/usr/bin/env node
// Validates the JSON-LD in the built site (WEBSITE.md §17), ported from mistico.dev.
//
// Every <script type="application/ld+json"> in dist/**/*.html must parse. Each
// top-level object in it (a block may hold one object or an array) must have
// @context https://schema.org, a known @type, and the fields Google's rich results
// need for that type. Pages in EXPECTED must carry their types; so must every help
// article (TechArticle + BreadcrumbList).
//
// Usage: make check-schema  (after make build)

import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');

// Page → schema types it must contain. Help articles are added below.
const EXPECTED = {
  '/index.html': ['SoftwareApplication'],
  '/support/index.html': ['FAQPage'],
};
const HELP_ARTICLE = /^\/help\/[^/]+\/index\.html$/;
const HELP_TYPES = ['TechArticle', 'BreadcrumbList'];

const nonEmpty = (v) => (typeof v === 'string' ? v.trim() !== '' : v !== undefined && v !== null);
const isoDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v);
const organization = (o) => o?.['@type'] === 'Organization' && nonEmpty(o?.name);

const RULES = {
  SoftwareApplication(d, err) {
    for (const k of ['name', 'operatingSystem', 'applicationCategory', 'offers']) if (!nonEmpty(d[k])) err(`missing ${k}`);
    const offers = Array.isArray(d.offers) ? d.offers : [d.offers];
    offers.filter(Boolean).forEach((o, i) => {
      if (o['@type'] !== 'Offer') err(`offers[${i}] is not an Offer`);
      if (!/^\d+(\.\d+)?$/.test(String(o.price ?? ''))) err(`offers[${i}].price "${o.price}" is not a number`);
      if (!/^[A-Z]{3}$/.test(String(o.priceCurrency ?? ''))) err(`offers[${i}].priceCurrency is not an ISO 4217 code`);
    });
  },
  FAQPage(d, err) {
    if (!Array.isArray(d.mainEntity) || d.mainEntity.length === 0) return err('mainEntity must be a non-empty array');
    d.mainEntity.forEach((q, i) => {
      if (q['@type'] !== 'Question') err(`mainEntity[${i}] is not a Question`);
      if (!nonEmpty(q.name)) err(`mainEntity[${i}] has no name`);
      if (q.acceptedAnswer?.['@type'] !== 'Answer' || !nonEmpty(q.acceptedAnswer?.text)) err(`mainEntity[${i}] has no acceptedAnswer text`);
      if (/<[a-z]/i.test(q.acceptedAnswer?.text ?? '')) err(`mainEntity[${i}] answer contains HTML`);
    });
  },
  TechArticle(d, err) {
    if (!nonEmpty(d.headline)) err('missing headline');
    else if (d.headline.length > 110) err('headline is longer than 110 characters');
    if (!organization(d.author)) err('author is not a named Organization');
    if (!organization(d.publisher)) err('publisher is not a named Organization');
    if (!isoDate(d.dateModified ?? d.datePublished)) err('needs dateModified or datePublished as an ISO date');
  },
  BreadcrumbList(d, err) {
    if (!Array.isArray(d.itemListElement) || d.itemListElement.length === 0) return err('itemListElement must be a non-empty array');
    d.itemListElement.forEach((item, i) => {
      if (item['@type'] !== 'ListItem') err(`itemListElement[${i}] is not a ListItem`);
      if (item.position !== i + 1) err(`itemListElement[${i}].position should be ${i + 1}`);
      if (!nonEmpty(item.name)) err(`itemListElement[${i}] has no name`);
    });
  },
};

if (!existsSync(DIST)) {
  console.error('check:schema — dist/ not found. Run `make build` first.');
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

const BLOCK = /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g;
const errors = [];
let count = 0;
const pages = new Set();

for (const file of htmlFiles(DIST)) {
  const page = '/' + file.slice(DIST.length + 1);
  pages.add(page);
  const html = readFileSync(file, 'utf8');
  const found = new Set();
  for (const match of html.matchAll(BLOCK)) {
    const err = (msg) => errors.push(`${page}: ${msg}`);
    let data;
    try {
      data = JSON.parse(match[1]);
    } catch (e) {
      err(`invalid JSON (${e.message})`);
      continue;
    }
    for (const item of Array.isArray(data) ? data : [data]) {
      count++;
      if (item['@context'] !== 'https://schema.org') err('@context must be https://schema.org');
      const type = item['@type'];
      const rule = RULES[type];
      if (!rule) {
        err(`unknown @type "${type}" (add a rule to scripts/validate-schema.mjs)`);
        continue;
      }
      found.add(type);
      rule(item, (msg) => err(`${type}: ${msg}`));
    }
  }
  const expected = EXPECTED[page] ?? (HELP_ARTICLE.test(page) ? HELP_TYPES : []);
  for (const type of expected) if (!found.has(type)) errors.push(`${page}: expected ${type} JSON-LD`);
}

for (const page of Object.keys(EXPECTED)) {
  if (!pages.has(page)) errors.push(`${page}: page not built`);
}

if (errors.length > 0) {
  console.error(`check:schema — ${errors.length} problem(s):\n`);
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}
console.log(`check:schema — ${count} JSON-LD object(s) valid.`);
