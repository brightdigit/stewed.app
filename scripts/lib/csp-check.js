// Pure helpers for scripts/check-csp.js, unit-tested in csp-check.test.js.
// No file-system access here.
//
// The site's CSP is a <meta http-equiv="content-security-policy"> tag (src/lib/csp.ts).
// These helpers read it back out of a built page and check that the page's own
// forms, scripts, styles and inline handlers are allowed by it, so a new form
// target or an unhashed inline script fails the build instead of the browser.

import { createHash } from 'node:crypto';

const META = /<meta\s+http-equiv\s*=\s*["']content-security-policy["'][^>]*>/i;

function decodeEntities(text) {
  return text
    .replace(/&#39;|&#x27;|&apos;/gi, "'")
    .replace(/&quot;|&#34;/gi, '"')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&');
}

function attr(tag, name) {
  const m = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
  if (!m) return null;
  return decodeEntities(m[1] ?? m[2] ?? m[3] ?? '');
}

/** Every CSP meta tag's content in a page (a page should have exactly one). */
export function cspMetaContents(html) {
  const out = [];
  for (const m of html.matchAll(new RegExp(META.source, 'gi'))) {
    const content = attr(m[0], 'content');
    if (content !== null) out.push(content);
  }
  return out;
}

/** Parses a policy string into a Map of directive name → source list. First wins. */
export function parsePolicy(content) {
  const directives = new Map();
  for (const part of content.split(';')) {
    const tokens = part.trim().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) continue;
    const name = tokens[0].toLowerCase();
    if (!directives.has(name)) directives.set(name, tokens.slice(1));
  }
  return directives;
}

/** The source list that governs `name`, falling back to default-src (or null: no restriction). */
export function effectiveSources(policy, name, fallbacks = ['default-src']) {
  if (policy.has(name)) return policy.get(name);
  for (const f of fallbacks) if (policy.has(f)) return policy.get(f);
  return null;
}

/** Whether a URL (resolved against the page) matches a CSP source list. */
export function urlAllowed(sources, url, siteOrigin) {
  if (sources === null) return true;
  const target = new URL(url, siteOrigin);
  for (const raw of sources) {
    const source = raw.toLowerCase();
    if (source === "'none'") continue;
    if (source === "'self'") {
      if (target.origin === new URL(siteOrigin).origin) return true;
      continue;
    }
    if (source === '*') {
      if (['http:', 'https:'].includes(target.protocol)) return true;
      continue;
    }
    if (/^[a-z][a-z0-9+.-]*:$/.test(source)) {
      if (target.protocol === source || (source === 'http:' && target.protocol === 'https:')) return true;
      continue;
    }
    if (source.startsWith("'")) continue; // keywords, hashes, nonces
    const m = /^(?:([a-z][a-z0-9+.-]*):\/\/)?(\*\.)?([^/:]+)(?::(\d+|\*))?(\/.*)?$/.exec(source);
    if (!m) continue;
    const [, scheme, wildcard, host, port, path] = m;
    if (scheme && `${scheme}:` !== target.protocol && !(scheme === 'http' && target.protocol === 'https:')) continue;
    if (!scheme && target.protocol !== 'https:' && target.protocol !== 'http:') continue;
    const hostOk = wildcard ? target.hostname.endsWith(`.${host}`) : target.hostname === host;
    if (!hostOk) continue;
    if (port && port !== '*' && (target.port || (target.protocol === 'https:' ? '443' : '80')) !== port) continue;
    if (path) {
      if (path.endsWith('/') ? !target.pathname.startsWith(path) : target.pathname !== path) continue;
    }
    return true;
  }
  return false;
}

/** The CSP hash source for an inline element's text. */
export function sha256Source(text) {
  return `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`;
}

/** Whether an inline <script>/<style> with this text runs under a source list. */
export function inlineAllowed(sources, text) {
  if (sources === null) return true;
  const lower = sources.map((s) => s.toLowerCase());
  if (sources.includes(sha256Source(text))) return true;
  // 'unsafe-inline' is ignored once a hash or nonce is present.
  const hasHashOrNonce = lower.some((s) => /^'(sha256|sha384|sha512|nonce)-/.test(s));
  return lower.includes("'unsafe-inline'") && !hasHashOrNonce;
}

// Script types the browser doesn't execute (data blocks) aren't governed by script-src.
const EXECUTABLE_SCRIPT_TYPES = new Set(['', 'module', 'text/javascript', 'application/javascript']);

/**
 * Every CSP problem in one built page. `page` labels messages; `siteOrigin` is the
 * origin the page is served from ('self').
 */
export function cspProblems(html, { page, siteOrigin }) {
  const problems = [];
  const err = (msg) => problems.push(`${page}: ${msg}`);

  const metas = cspMetaContents(html);
  if (metas.length !== 1) {
    err(`expected one CSP <meta> tag, found ${metas.length}`);
    if (metas.length === 0) return problems;
  }
  const policy = parsePolicy(metas[0]);

  const formAction = effectiveSources(policy, 'form-action', []); // no default-src fallback
  for (const m of html.matchAll(/<form\b[^>]*>/gi)) {
    const action = attr(m[0], 'action') || '';
    const url = action === '' ? siteOrigin : action;
    if (!urlAllowed(formAction, url, siteOrigin)) {
      err(`<form action="${action}"> is blocked by form-action ${formAction?.join(' ')}`);
    }
  }
  // Submit buttons can override the form's target.
  for (const m of html.matchAll(/<(?:button|input)\b[^>]*\sformaction\s*=[^>]*>/gi)) {
    const action = attr(m[0], 'formaction') || '';
    if (action && !urlAllowed(formAction, action, siteOrigin)) {
      err(`formaction="${action}" is blocked by form-action ${formAction?.join(' ')}`);
    }
  }

  const scriptSrc = effectiveSources(policy, 'script-src-elem', ['script-src', 'default-src']);
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const tag = `<script${m[1]}>`;
    const type = (attr(tag, 'type') ?? '').trim().toLowerCase();
    if (!EXECUTABLE_SCRIPT_TYPES.has(type)) continue;
    const src = attr(tag, 'src');
    if (src !== null) {
      if (!urlAllowed(scriptSrc, src, siteOrigin)) err(`<script src="${src}"> is blocked by script-src`);
      continue;
    }
    if (!inlineAllowed(scriptSrc, m[2])) {
      err(`inline <script${m[1]}> (${sha256Source(m[2])}) is not allowed by script-src`);
    }
  }

  const styleSrc = effectiveSources(policy, 'style-src-elem', ['style-src', 'default-src']);
  for (const m of html.matchAll(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi)) {
    if (!inlineAllowed(styleSrc, m[2])) {
      err(`inline <style> (${sha256Source(m[2])}) is not allowed by style-src`);
    }
  }

  // Inline event handlers and javascript: URLs never run without 'unsafe-inline'
  // ('unsafe-hashes' aside), so flag them outright unless the policy allows it.
  const attrSrc = effectiveSources(policy, 'script-src-attr', ['script-src', 'default-src']);
  const handlersAllowed = attrSrc === null || attrSrc.map((s) => s.toLowerCase()).includes("'unsafe-inline'");
  if (!handlersAllowed) {
    for (const m of html.matchAll(/<[a-z][a-z0-9-]*\b[^>]*?\s(on[a-z]+)\s*=/gi)) {
      err(`inline event handler ${m[1]}= is blocked by script-src`);
    }
    for (const m of html.matchAll(/\s(?:href|action|formaction)\s*=\s*["']?\s*javascript:/gi)) {
      err(`javascript: URL (${m[0].trim()}) is blocked by script-src`);
    }
  }

  return problems;
}
