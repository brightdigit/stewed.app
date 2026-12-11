// Pure JSON-LD structured data validator for the built site (WEBSITE.md §17),
// unit-tested in validate-schema.test.js. No file-system access here; the CLI is
// scripts/validate-schema.mjs (`make check-schema`).
//
// Extracts `<script type="application/ld+json">` blocks from HTML, parses them,
// and validates `@context`, `@type` and required properties for every schema.org
// type used on the site (SoftwareApplication, TechArticle, HowTo, FAQPage,
// Organization, BreadcrumbList) plus their nested objects. validateSitePages also
// checks that the pages in EXPECTED_TYPES (and every help article) carry their
// types, and that those pages were built.

const SCRIPT_TAG = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
// `(?:^|\s)` rather than `\b`, so `data-type="application/ld+json"` doesn't count.
const TYPE_ATTR = /(?:^|\s)type\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2}))?$/;
const CURRENCY_CODE = /^[A-Z]{3}$/;
const HTML_TAG = /<[a-z!/]/i;
const MAX_HEADLINE = 110;

/** Page (path under dist/) → schema types it must contain. Help articles use HELP_ARTICLE_TYPES. */
export const EXPECTED_TYPES = {
  '/index.html': ['SoftwareApplication'],
  '/support/index.html': ['FAQPage'],
};
export const HELP_ARTICLE = /^\/help\/[^/]+\/index\.html$/;
export const HELP_ARTICLE_TYPES = ['TechArticle', 'BreadcrumbList'];

const SUPPORTED_TOP_LEVEL_TYPES = new Set([
  'SoftwareApplication',
  'TechArticle',
  'HowTo',
  'FAQPage',
  'Organization',
  'BreadcrumbList',
]);

/** Every `<script type="application/ld+json">` body in an HTML document. */
export function jsonLdBlocksIn(html) {
  const blocks = [];
  let match;
  SCRIPT_TAG.lastIndex = 0;
  while ((match = SCRIPT_TAG.exec(html)) !== null) {
    const attrs = match[1];
    const typeMatch = TYPE_ATTR.exec(attrs);
    if (!typeMatch) continue;
    const rawType = (typeMatch[1] ?? typeMatch[2] ?? typeMatch[3] ?? '').split(';')[0].trim().toLowerCase();
    if (rawType === 'application/ld+json') {
      blocks.push(match[2]);
    }
  }
  return blocks;
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isHttpUrl(value) {
  if (!isNonEmptyString(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

function isValidIsoDate(value) {
  if (!isNonEmptyString(value) || !ISO_DATE.test(value)) return false;
  return !Number.isNaN(Date.parse(value));
}

function isValidSchemaOrgContext(context) {
  const matches = (value) => value === 'https://schema.org' || value === 'https://schema.org/';
  if (typeof context === 'string') return matches(context);
  if (Array.isArray(context)) return context.some((entry) => typeof entry === 'string' && matches(entry));
  return false;
}

function extractTypes(node) {
  const raw = node['@type'];
  if (typeof raw === 'string') return isNonEmptyString(raw) ? [raw.trim()] : [];
  if (Array.isArray(raw)) {
    if (raw.length === 0 || !raw.every(isNonEmptyString)) return [];
    return raw.map((entry) => entry.trim());
  }
  return [];
}

function isValidPrice(value) {
  if (typeof value === 'number') return Number.isFinite(value) && value >= 0;
  if (isNonEmptyString(value)) {
    const parsed = Number(value.trim());
    return Number.isFinite(parsed) && parsed >= 0;
  }
  return false;
}

function validateOffer(node, prefix, problems) {
  if (!isPlainObject(node)) {
    problems.push(`${prefix}: expected an Offer object`);
    return;
  }
  const types = extractTypes(node);
  if (!types.includes('Offer')) {
    problems.push(`${prefix}: expected @type "Offer"`);
  }
  if (!isValidPrice(node.price)) {
    problems.push(`${prefix}: missing or invalid price`);
  }
  if (!isNonEmptyString(node.priceCurrency) || !CURRENCY_CODE.test(node.priceCurrency.trim())) {
    problems.push(`${prefix}: missing or invalid priceCurrency (expected 3-letter ISO code)`);
  }
}

function validateOrganization(node, prefix, problems, { requireUrl = true } = {}) {
  if (!isPlainObject(node)) {
    problems.push(`${prefix}: expected an Organization object`);
    return;
  }
  const types = extractTypes(node);
  if (!types.includes('Organization')) {
    problems.push(`${prefix}: expected @type "Organization"`);
  }
  if (!isNonEmptyString(node.name)) {
    problems.push(`${prefix}: Organization is missing required "name"`);
  }
  if (requireUrl ? !isHttpUrl(node.url) : node.url !== undefined && !isHttpUrl(node.url)) {
    problems.push(`${prefix}: Organization is missing valid "url"`);
  }
}

function validateAuthorOrPublisher(node, prefix, problems, { allowPerson = true } = {}) {
  if (!isPlainObject(node)) {
    problems.push(`${prefix}: expected an ${allowPerson ? 'Organization or Person' : 'Organization'} object`);
    return;
  }
  const types = extractTypes(node);
  if (types.includes('Organization')) {
    // Google doesn't require url on an author/publisher; check it only when present.
    validateOrganization(node, prefix, problems, { requireUrl: false });
    return;
  }
  if (allowPerson && types.includes('Person')) {
    if (!isNonEmptyString(node.name)) {
      problems.push(`${prefix}: Person is missing required "name"`);
    }
    if (node.url !== undefined && !isHttpUrl(node.url)) {
      problems.push(`${prefix}: Person has invalid "url"`);
    }
    return;
  }
  problems.push(`${prefix}: expected @type ${allowPerson ? '"Organization" or "Person"' : '"Organization"'}`);
}

function validateSoftwareApplication(node, prefix, problems, { isTopLevel }) {
  if (!isNonEmptyString(node.name)) {
    problems.push(`${prefix}: SoftwareApplication is missing required "name"`);
  }
  if (isTopLevel) {
    if (!isNonEmptyString(node.applicationCategory)) {
      problems.push(`${prefix}: SoftwareApplication is missing required "applicationCategory"`);
    }
    if (!isNonEmptyString(node.operatingSystem)) {
      problems.push(`${prefix}: SoftwareApplication is missing required "operatingSystem"`);
    }
    if (node.offers === undefined) {
      problems.push(`${prefix}: SoftwareApplication is missing required "offers"`);
    } else if (Array.isArray(node.offers)) {
      if (node.offers.length === 0) {
        problems.push(`${prefix}: SoftwareApplication "offers" array must not be empty`);
      } else {
        node.offers.forEach((offer, index) => validateOffer(offer, `${prefix}.offers[${index}]`, problems));
      }
    } else {
      validateOffer(node.offers, `${prefix}.offers`, problems);
    }
  } else {
    if (node.applicationCategory !== undefined && !isNonEmptyString(node.applicationCategory)) {
      problems.push(`${prefix}: SoftwareApplication has invalid "applicationCategory"`);
    }
    if (node.operatingSystem !== undefined && !isNonEmptyString(node.operatingSystem)) {
      problems.push(`${prefix}: SoftwareApplication has invalid "operatingSystem"`);
    }
    if (node.offers !== undefined) {
      const offers = Array.isArray(node.offers) ? node.offers : [node.offers];
      offers.forEach((offer, index) => validateOffer(offer, `${prefix}.offers[${index}]`, problems));
    }
  }

  if (node.description !== undefined && !isNonEmptyString(node.description)) {
    problems.push(`${prefix}: SoftwareApplication has invalid "description"`);
  }
  if (node.url !== undefined && !isHttpUrl(node.url)) {
    problems.push(`${prefix}: SoftwareApplication has invalid "url"`);
  }
  if (node.downloadUrl !== undefined && !isHttpUrl(node.downloadUrl)) {
    problems.push(`${prefix}: SoftwareApplication has invalid "downloadUrl"`);
  }
  if (node.license !== undefined && !isHttpUrl(node.license)) {
    problems.push(`${prefix}: SoftwareApplication has invalid "license"`);
  }
  if (node.softwareVersion !== undefined && !isNonEmptyString(node.softwareVersion)) {
    problems.push(`${prefix}: SoftwareApplication has invalid "softwareVersion"`);
  }
  if (node.publisher !== undefined) {
    validateAuthorOrPublisher(node.publisher, `${prefix}.publisher`, problems, { allowPerson: true });
  }
}

function validateTechArticle(node, prefix, problems) {
  if (!isNonEmptyString(node.headline)) {
    problems.push(`${prefix}: TechArticle is missing required "headline"`);
  } else if (node.headline.length > MAX_HEADLINE) {
    problems.push(`${prefix}: TechArticle "headline" is longer than ${MAX_HEADLINE} characters`);
  }
  if (!isNonEmptyString(node.description)) {
    problems.push(`${prefix}: TechArticle is missing required "description"`);
  }
  if (!isHttpUrl(node.url)) {
    problems.push(`${prefix}: TechArticle is missing valid "url"`);
  }
  if (node.datePublished === undefined && node.dateModified === undefined) {
    problems.push(`${prefix}: TechArticle is missing required "dateModified" or "datePublished"`);
  }
  if (node.datePublished !== undefined && !isValidIsoDate(node.datePublished)) {
    problems.push(`${prefix}: TechArticle has invalid "datePublished"`);
  }
  if (node.dateModified !== undefined && !isValidIsoDate(node.dateModified)) {
    problems.push(`${prefix}: TechArticle has invalid "dateModified"`);
  }
  if (node.author === undefined) {
    problems.push(`${prefix}: TechArticle is missing required "author"`);
  } else if (Array.isArray(node.author)) {
    if (node.author.length === 0) {
      problems.push(`${prefix}: TechArticle "author" array must not be empty`);
    } else {
      node.author.forEach((author, index) => validateAuthorOrPublisher(author, `${prefix}.author[${index}]`, problems));
    }
  } else {
    validateAuthorOrPublisher(node.author, `${prefix}.author`, problems);
  }
  if (node.publisher === undefined) {
    problems.push(`${prefix}: TechArticle is missing required "publisher"`);
  } else {
    validateAuthorOrPublisher(node.publisher, `${prefix}.publisher`, problems, { allowPerson: false });
  }
  if (node.mainEntityOfPage !== undefined) {
    const page = node.mainEntityOfPage;
    const validString = isHttpUrl(page);
    const validWebPage =
      isPlainObject(page) && extractTypes(page).includes('WebPage') && (isHttpUrl(page['@id']) || isHttpUrl(page.url));
    if (!validString && !validWebPage) {
      problems.push(`${prefix}: TechArticle has invalid "mainEntityOfPage"`);
    }
  }
  if (node.about !== undefined && isPlainObject(node.about) && node.about['@type'] !== undefined) {
    problems.push(...validateNode(node.about, { requireContext: false, isTopLevel: false, prefix: `${prefix}.about` }));
  }
}

function validateHowToStep(step, prefix, problems) {
  if (isNonEmptyString(step)) return;
  if (!isPlainObject(step)) {
    problems.push(`${prefix}: expected a string, HowToStep, or HowToSection`);
    return;
  }
  const types = extractTypes(step);
  if (types.includes('HowToStep')) {
    if (!isNonEmptyString(step.text) && !isNonEmptyString(step.name)) {
      problems.push(`${prefix}: HowToStep is missing required "text" or "name"`);
    }
    return;
  }
  if (types.includes('HowToSection')) {
    if (!isNonEmptyString(step.name)) {
      problems.push(`${prefix}: HowToSection is missing required "name"`);
    }
    if (!Array.isArray(step.itemListElement) || step.itemListElement.length === 0) {
      problems.push(`${prefix}: HowToSection is missing non-empty "itemListElement"`);
    } else {
      step.itemListElement.forEach((sub, index) => validateHowToStep(sub, `${prefix}.itemListElement[${index}]`, problems));
    }
    return;
  }
  problems.push(`${prefix}: expected @type "HowToStep" or "HowToSection"`);
}

function validateHowTo(node, prefix, problems) {
  if (!isNonEmptyString(node.name)) {
    problems.push(`${prefix}: HowTo is missing required "name"`);
  }
  if (!Array.isArray(node.step) || node.step.length === 0) {
    problems.push(`${prefix}: HowTo is missing non-empty "step" array`);
  } else {
    node.step.forEach((step, index) => validateHowToStep(step, `${prefix}.step[${index}]`, problems));
  }
  if (node.description !== undefined && !isNonEmptyString(node.description)) {
    problems.push(`${prefix}: HowTo has invalid "description"`);
  }
  if (node.url !== undefined && !isHttpUrl(node.url)) {
    problems.push(`${prefix}: HowTo has invalid "url"`);
  }
}

function validateFaqPage(node, prefix, problems) {
  if (!Array.isArray(node.mainEntity) || node.mainEntity.length === 0) {
    problems.push(`${prefix}: FAQPage is missing non-empty "mainEntity" array`);
    return;
  }
  node.mainEntity.forEach((question, index) => {
    const qPrefix = `${prefix}.mainEntity[${index}]`;
    if (!isPlainObject(question)) {
      problems.push(`${qPrefix}: expected a Question object`);
      return;
    }
    if (!extractTypes(question).includes('Question')) {
      problems.push(`${qPrefix}: expected @type "Question"`);
    }
    if (!isNonEmptyString(question.name)) {
      problems.push(`${qPrefix}: Question is missing required "name"`);
    }
    const answer = question.acceptedAnswer;
    if (!isPlainObject(answer)) {
      problems.push(`${qPrefix}: Question is missing required "acceptedAnswer" object`);
      return;
    }
    if (!extractTypes(answer).includes('Answer')) {
      problems.push(`${qPrefix}.acceptedAnswer: expected @type "Answer"`);
    }
    if (!isNonEmptyString(answer.text)) {
      problems.push(`${qPrefix}.acceptedAnswer: Answer is missing required "text"`);
    } else if (HTML_TAG.test(answer.text)) {
      problems.push(`${qPrefix}.acceptedAnswer: Answer "text" contains HTML`);
    }
  });
}

function validateBreadcrumbList(node, prefix, problems) {
  if (!Array.isArray(node.itemListElement) || node.itemListElement.length === 0) {
    problems.push(`${prefix}: BreadcrumbList is missing non-empty "itemListElement" array`);
    return;
  }
  const lastIndex = node.itemListElement.length - 1;
  node.itemListElement.forEach((entry, index) => {
    const itemPrefix = `${prefix}.itemListElement[${index}]`;
    if (!isPlainObject(entry)) {
      problems.push(`${itemPrefix}: expected a ListItem object`);
      return;
    }
    if (!extractTypes(entry).includes('ListItem')) {
      problems.push(`${itemPrefix}: expected @type "ListItem"`);
    }
    if (!Number.isInteger(entry.position) || entry.position !== index + 1) {
      problems.push(`${itemPrefix}: ListItem "position" must be ${index + 1}`);
    }
    if (!isNonEmptyString(entry.name)) {
      problems.push(`${itemPrefix}: ListItem is missing required "name"`);
    }
    const hasItem = entry.item !== undefined;
    if (!hasItem && index < lastIndex) {
      problems.push(`${itemPrefix}: ListItem is missing required "item" URL`);
    } else if (hasItem) {
      const validUrl = isHttpUrl(entry.item);
      const validThing = isPlainObject(entry.item) && isHttpUrl(entry.item['@id']);
      if (!validUrl && !validThing) {
        problems.push(`${itemPrefix}: ListItem has invalid "item" URL`);
      }
    }
  });
}

/**
 * Validate a single JSON-LD entity object. Returns a list of problem messages.
 */
export function validateNode(node, { requireContext = true, isTopLevel = true, prefix = 'node' } = {}) {
  const problems = [];
  if (!isPlainObject(node)) {
    return [`${prefix}: expected a JSON object`];
  }

  if (requireContext) {
    if (!isValidSchemaOrgContext(node['@context'])) {
      problems.push(`${prefix}: missing or invalid "@context" (expected "https://schema.org")`);
    }
  } else if (node['@context'] !== undefined && !isValidSchemaOrgContext(node['@context'])) {
    problems.push(`${prefix}: invalid "@context" (expected "https://schema.org")`);
  }

  const types = extractTypes(node);
  if (types.length === 0) {
    problems.push(`${prefix}: missing or invalid "@type"`);
    return problems;
  }

  let matchedSupported = false;
  for (const type of types) {
    switch (type) {
      case 'SoftwareApplication':
        matchedSupported = true;
        validateSoftwareApplication(node, prefix, problems, { isTopLevel });
        break;
      case 'TechArticle':
        matchedSupported = true;
        validateTechArticle(node, prefix, problems);
        break;
      case 'HowTo':
        matchedSupported = true;
        validateHowTo(node, prefix, problems);
        break;
      case 'FAQPage':
        matchedSupported = true;
        validateFaqPage(node, prefix, problems);
        break;
      case 'Organization':
        matchedSupported = true;
        validateOrganization(node, prefix, problems);
        break;
      case 'BreadcrumbList':
        matchedSupported = true;
        validateBreadcrumbList(node, prefix, problems);
        break;
      default:
        break;
    }
  }

  if (isTopLevel && !matchedSupported) {
    problems.push(
      `${prefix}: unsupported @type "${types.join(', ')}" (supported: ${[...SUPPORTED_TOP_LEVEL_TYPES].join(', ')})`,
    );
  }

  return problems;
}

function validateTopLevelEntry(entry, prefix, problems, typesOut) {
  if (!isPlainObject(entry)) {
    problems.push(`${prefix}: expected a JSON object`);
    return;
  }

  if (entry['@graph'] !== undefined) {
    if (!isValidSchemaOrgContext(entry['@context'])) {
      problems.push(`${prefix}: missing or invalid "@context" (expected "https://schema.org")`);
    }
    if (!Array.isArray(entry['@graph']) || entry['@graph'].length === 0) {
      problems.push(`${prefix}: "@graph" must be a non-empty array`);
      return;
    }
    entry['@graph'].forEach((item, index) => {
      const itemPrefix = `${prefix}.@graph[${index}]`;
      problems.push(...validateNode(item, { requireContext: false, isTopLevel: true, prefix: itemPrefix }));
      if (isPlainObject(item)) typesOut.push(...extractTypes(item));
    });
    return;
  }

  problems.push(...validateNode(entry, { requireContext: true, isTopLevel: true, prefix }));
  typesOut.push(...extractTypes(entry));
}

/**
 * Parse and validate one raw `<script type="application/ld+json">` block.
 * Supports single objects, arrays of objects, and `@graph` containers.
 */
export function validateJsonLdBlock(raw, { source = '<inline>', blockIndex = 1 } = {}) {
  const prefix = `${source} (block #${blockIndex})`;
  if (!isNonEmptyString(raw)) {
    return { problems: [`${prefix}: empty JSON-LD script block`], types: [] };
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    return { problems: [`${prefix}: invalid JSON: ${error.message}`], types: [] };
  }

  const problems = [];
  const types = [];

  if (Array.isArray(parsed)) {
    if (parsed.length === 0) {
      problems.push(`${prefix}: JSON-LD array must not be empty`);
    } else {
      parsed.forEach((item, index) => validateTopLevelEntry(item, `${prefix}[${index}]`, problems, types));
    }
  } else if (isPlainObject(parsed)) {
    validateTopLevelEntry(parsed, prefix, problems, types);
  } else {
    problems.push(`${prefix}: JSON-LD root must be a JSON object or non-empty array`);
  }

  return { problems, types };
}

/** Validate all JSON-LD blocks inside a single HTML document. */
export function validateHtml(html, source = '<html-document>') {
  const rawBlocks = jsonLdBlocksIn(html);
  const problems = [];
  const types = [];

  rawBlocks.forEach((raw, index) => {
    const result = validateJsonLdBlock(raw, { source, blockIndex: index + 1 });
    problems.push(...result.problems);
    types.push(...result.types);
  });

  return {
    blocks: rawBlocks.length,
    entities: types.length,
    types,
    problems,
  };
}

/** Types a page must carry: from `expected`, else the help-article types, else none. */
export function expectedTypesFor(source, { expected = EXPECTED_TYPES, helpArticle = HELP_ARTICLE, helpTypes = HELP_ARTICLE_TYPES } = {}) {
  if (Object.hasOwn(expected, source)) return expected[source];
  return helpArticle.test(source) ? helpTypes : [];
}

/**
 * Validate every HTML page in a built site. Fails if any block is invalid, if
 * zero JSON-LD blocks are found across the entire site, if a page misses a type
 * it must carry (expectedTypesFor), or if a page in `expected` wasn't built.
 * `pages` is `[{ source: '/support/index.html', html }]`.
 */
export function validateSitePages(pages, options = {}) {
  const expected = options.expected ?? EXPECTED_TYPES;
  let pagesScanned = 0;
  let pagesWithSchema = 0;
  let blocks = 0;
  let entities = 0;
  const typeCounts = {};
  const problems = [];

  for (const { source, html } of pages) {
    pagesScanned += 1;
    const result = validateHtml(html, source);
    if (result.blocks > 0) pagesWithSchema += 1;
    blocks += result.blocks;
    entities += result.entities;
    for (const type of result.types) {
      typeCounts[type] = (typeCounts[type] ?? 0) + 1;
    }
    problems.push(...result.problems);
    const found = new Set(result.types);
    for (const type of expectedTypesFor(source, { ...options, expected })) {
      if (!found.has(type)) problems.push(`${source}: expected ${type} JSON-LD`);
    }
  }

  const built = new Set(pages.map((page) => page.source));
  for (const source of Object.keys(expected)) {
    if (!built.has(source)) problems.push(`${source}: page not built`);
  }

  if (blocks === 0) {
    problems.push(`no <script type="application/ld+json"> blocks found across ${pagesScanned} HTML page(s)`);
  }

  return {
    pagesScanned,
    pagesWithSchema,
    blocks,
    entities,
    typeCounts,
    problems,
  };
}
