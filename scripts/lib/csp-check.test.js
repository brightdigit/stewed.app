import { describe, expect, it } from 'vitest';
import { cspMetaContents, cspProblems, inlineAllowed, parsePolicy, sha256Source, urlAllowed } from './csp-check.js';

const SITE = 'https://stewed.app';
const SCRIPT = "console.log('hi')";

function page(policy, body) {
  return `<html><head><meta http-equiv="content-security-policy" content="${policy}"></head><body>${body}</body></html>`;
}

describe('parsePolicy', () => {
  it('splits directives and keeps the first of duplicates', () => {
    const p = parsePolicy("default-src 'self';form-action 'self' https://a.example; form-action 'none'");
    expect(p.get('default-src')).toEqual(["'self'"]);
    expect(p.get('form-action')).toEqual(["'self'", 'https://a.example']);
  });

  it('reads the meta content, decoding entities', () => {
    expect(cspMetaContents(page('script-src &#39;self&#39;', ''))).toEqual(["script-src 'self'"]);
  });
});

describe('urlAllowed', () => {
  const sources = ["'self'", 'https://buttondown.com'];
  it('matches self, relative URLs and listed origins', () => {
    expect(urlAllowed(sources, '/search', SITE)).toBe(true);
    expect(urlAllowed(sources, 'https://stewed.app/x', SITE)).toBe(true);
    expect(urlAllowed(sources, 'https://buttondown.com/api/emails/embed-subscribe/brightdigit', SITE)).toBe(true);
  });
  it('rejects other origins and none', () => {
    expect(urlAllowed(sources, 'https://evil.example/', SITE)).toBe(false);
    expect(urlAllowed(["'none'"], '/x', SITE)).toBe(false);
  });
  it('handles wildcard hosts and paths', () => {
    expect(urlAllowed(['https://*.example.com'], 'https://a.example.com/x', SITE)).toBe(true);
    expect(urlAllowed(['https://example.com/api/'], 'https://example.com/api/x', SITE)).toBe(true);
    expect(urlAllowed(['https://example.com/api/'], 'https://example.com/other', SITE)).toBe(false);
  });
});

describe('inlineAllowed', () => {
  it('needs the hash, and ignores unsafe-inline once hashes are present', () => {
    expect(inlineAllowed(["'self'", sha256Source(SCRIPT)], SCRIPT)).toBe(true);
    expect(inlineAllowed(["'self'"], SCRIPT)).toBe(false);
    expect(inlineAllowed(["'unsafe-inline'"], SCRIPT)).toBe(true);
    expect(inlineAllowed(["'unsafe-inline'", "'sha256-AAAA'"], SCRIPT)).toBe(false);
  });
});

describe('cspProblems', () => {
  const ok = `default-src 'self'; form-action 'self' https://buttondown.com; script-src 'self' ${sha256Source(SCRIPT)}`;

  it('passes a page whose forms and scripts the policy allows', () => {
    const html = page(
      ok,
      `<form action="https://buttondown.com/api/emails/embed-subscribe/brightdigit" method="post"></form>
       <form></form>
       <script type="module">${SCRIPT}</script>
       <script src="/_astro/app.js"></script>
       <script type="application/ld+json">{"@context":"https://schema.org"}</script>`,
    );
    expect(cspProblems(html, { page: '/', siteOrigin: SITE })).toEqual([]);
  });

  it('flags a form posting to an origin form-action does not list', () => {
    const html = page("form-action 'self'", '<form action="https://buttondown.com/api/x" method="post"></form>');
    const problems = cspProblems(html, { page: '/', siteOrigin: SITE });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/form-action/);
  });

  it('flags an inline script whose hash is not listed', () => {
    const html = page(ok, '<script>alert(1)</script>');
    expect(cspProblems(html, { page: '/', siteOrigin: SITE })[0]).toMatch(/inline <script>.*not allowed by script-src/);
  });

  it('flags external scripts from unlisted origins and inline event handlers', () => {
    const html = page(ok, '<script src="https://cdn.example/x.js"></script><button onclick="go()">Go</button>');
    const problems = cspProblems(html, { page: '/', siteOrigin: SITE });
    expect(problems).toHaveLength(2);
  });

  it('flags a page without a CSP meta tag', () => {
    expect(cspProblems('<html></html>', { page: '/', siteOrigin: SITE })[0]).toMatch(/expected one CSP <meta> tag/);
  });
});
