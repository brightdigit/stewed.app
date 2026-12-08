// Pure helpers for scripts/check-links.js and scripts/check-deploy-ready.js,
// unit-tested in site-checks.test.js. No file-system access here.

/** Strip the query string and fragment, and any trailing slash (`/` stays `/`). */
export function normalizePath(href) {
  const path = href.split('#')[0].split('?')[0];
  if (path === '/' || path === '') return '/';
  return path.replace(/\/+$/, '').replace(/\/index\.html$/, '') || '/';
}

/** The fragment of an href, decoded, or null. */
export function fragmentOf(href) {
  const i = href.indexOf('#');
  if (i === -1) return null;
  const fragment = href.slice(i + 1);
  if (fragment === '') return null;
  try {
    return decodeURIComponent(fragment);
  } catch {
    return fragment;
  }
}

const ATTR = /\b(href|src)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;

/** Every href/src value in an HTML document. */
export function linksIn(html) {
  const out = [];
  let match;
  ATTR.lastIndex = 0;
  while ((match = ATTR.exec(html)) !== null) {
    out.push({ attr: match[1].toLowerCase(), value: (match[2] ?? match[3] ?? '').trim() });
  }
  return out;
}

/** Every id (and legacy `name` anchor) in an HTML document. */
export function idsIn(html) {
  const ids = new Set();
  const ID = /\s(?:id|name)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  let match;
  while ((match = ID.exec(html)) !== null) ids.add(match[1] ?? match[2]);
  return ids;
}

/**
 * Classify a link value: 'internal' (root-relative path, optionally with a
 * fragment), 'same-page' (#fragment only), or null (external, mailto:, data:,
 * protocol-relative, relative paths…).
 */
export function linkKind(value) {
  if (value.startsWith('#')) return value.length > 1 ? 'same-page' : null;
  if (value.startsWith('/') && !value.startsWith('//')) return 'internal';
  return null;
}

/** Read the string literals of `export const NAME = [ … ]` from TypeScript source. */
export function readStringArray(source, name) {
  const block = constBlock(source, name);
  if (block === null) throw new Error(`${name} not found in src/config.ts`);
  return [...stripComments(block).matchAll(/'([^']*)'|"([^"]*)"/g)].map((m) => m[1] ?? m[2]);
}

/** The text of `export const NAME … = …;` up to the closing `];`, or null. */
export function constBlock(source, name) {
  const start = source.search(new RegExp(`export\\s+const\\s+${name}\\b`));
  if (start === -1) return null;
  const eq = source.indexOf('=', start);
  const open = source.indexOf('[', eq);
  if (eq === -1 || open === -1) return null;
  let depth = 0;
  for (let i = open; i < source.length; i += 1) {
    if (source[i] === '[') depth += 1;
    if (source[i] === ']') {
      depth -= 1;
      if (depth === 0) return source.slice(open, i + 1);
    }
  }
  return null;
}

export function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

export const SAMPLE_HOST = 'downloads.example.invalid';

/**
 * Deploy guard (WEBSITE.md R4.2, §20.3). Returns a list of problems; empty means
 * ready. `releasesJson` is the file's text, or null when it doesn't exist yet.
 */
export function deployProblems({ configSource, releasesJson }) {
  const problems = [];
  const hosts = constBlock(configSource, 'DOWNLOAD_HOSTS');
  if (hosts === null) {
    problems.push('src/config.ts has no DOWNLOAD_HOSTS.');
  } else if (stripComments(hosts).includes(SAMPLE_HOST)) {
    problems.push(`DOWNLOAD_HOSTS in src/config.ts still lists the sample host ${SAMPLE_HOST}.`);
  }
  if (releasesJson !== null) {
    let data;
    try {
      data = JSON.parse(releasesJson);
    } catch (error) {
      problems.push(`src/data/releases.json isn't valid JSON: ${error.message}`);
    }
    if (data && data.sample === true) {
      problems.push('src/data/releases.json is sample data ("sample": true). Replace it with a real release.');
    }
    if (releasesJson.includes(SAMPLE_HOST)) {
      problems.push(`src/data/releases.json still uses the sample host ${SAMPLE_HOST}.`);
    }
  }
  return problems;
}

/**
 * A matcher for scripts/check-links.allow entries. An entry is an exact path, or a
 * prefix ending in `*` (e.g. `/releases/v*`). Paths are compared normalized.
 */
export function allowMatcher(entries) {
  const exact = new Set();
  const prefixes = [];
  for (const entry of entries) {
    if (entry.endsWith('*')) prefixes.push(entry.slice(0, -1));
    else exact.add(normalizePath(entry));
  }
  return (path) => {
    const normalized = normalizePath(path);
    return exact.has(normalized) || prefixes.some((prefix) => normalized.startsWith(prefix));
  };
}

/**
 * Every Markdown inline link destination `[label](url)` in a text document
 * (excluding images `![alt](url)`).
 */
export function markdownLinksIn(text) {
  const out = [];
  const LINK = /(?<!!)\[[^\]]*\]\(\s*<?([^>\s)]+)>?(?:\s+["'][^"']*["'])?\s*\)/g;
  let match;
  while ((match = LINK.exec(text)) !== null) {
    out.push(match[1].trim());
  }
  return out;
}

/**
 * If `url` targets `siteUrl` (exact origin) or is a root-relative internal path,
 * return its root-relative path (preserving any query/fragment); otherwise null.
 */
export function internalPathOf(url, siteUrl) {
  const origin = siteUrl.replace(/\/+$/, '');
  if (url === origin) return '/';
  if (url.startsWith(`${origin}/`)) return url.slice(origin.length);
  if (url.startsWith(`${origin}#`) || url.startsWith(`${origin}?`)) return `/${url.slice(origin.length)}`;
  if (linkKind(url) === 'internal') return url;
  return null;
}
