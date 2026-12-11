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
 *
 * Real data: the sample host must be gone from DOWNLOAD_HOSTS and releases.json.
 * Sample data (`"sample": true`): the deploy build hides it (HIDE_SAMPLE_RELEASES=1)
 * and the site ships in the comingSoon state, so the built site is checked instead.
 * `distFiles` is every text file in dist/ as `{ path, text }` (path relative to
 * dist/, `/`-separated), or null when there is no build. It must contain no sample
 * host, no release-notes page for a sample tag and no appcast item.
 */
export function deployProblems({ configSource, releasesJson, distFiles = null }) {
  const problems = [];
  let data = null;
  if (releasesJson !== null) {
    try {
      data = JSON.parse(releasesJson);
    } catch (error) {
      problems.push(`src/data/releases.json isn't valid JSON: ${error.message}`);
      return problems;
    }
  }
  const hosts = constBlock(configSource, 'DOWNLOAD_HOSTS');
  if (hosts === null) problems.push('src/config.ts has no DOWNLOAD_HOSTS.');

  if (data?.sample === true) {
    const hint = 'Build with HIDE_SAMPLE_RELEASES=1 so the site ships without the sample data.';
    if (distFiles === null) {
      problems.push(`src/data/releases.json is sample data and there is no dist/ to check. ${hint}`);
      return problems;
    }
    const tags = new Set((Array.isArray(data.releases) ? data.releases : []).map((r) => r?.tag).filter(Boolean));
    for (const { path, text } of distFiles) {
      if (text.includes(SAMPLE_HOST)) problems.push(`dist/${path} mentions the sample host ${SAMPLE_HOST}. ${hint}`);
      const page = /^releases\/([^/]+)\/index\.html$/.exec(path);
      if (page && tags.has(page[1])) problems.push(`dist/${path} is a page for the sample release ${page[1]}. ${hint}`);
      if (path === 'appcast.xml' && /<item[\s>]/.test(text)) problems.push(`dist/appcast.xml lists sample releases. ${hint}`);
    }
    return problems;
  }

  if (hosts !== null && stripComments(hosts).includes(SAMPLE_HOST)) {
    problems.push(`DOWNLOAD_HOSTS in src/config.ts still lists the sample host ${SAMPLE_HOST}.`);
  }
  if (releasesJson !== null && releasesJson.includes(SAMPLE_HOST)) {
    problems.push(`src/data/releases.json still uses the sample host ${SAMPLE_HOST}.`);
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
