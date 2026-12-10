// Content-Security-Policy configuration (issue #33).
//
// Astro 7's `security.csp` emits `<meta http-equiv="content-security-policy">`
// with SHA-256 hashes for Astro's inlined <script> and <style> elements. The
// hashes are one site-wide list (every page carries the same policy), not
// per-page. BaseHead registers the site's directives and sources through
// `applyCsp(Astro.csp, ANALYTICS)` so analytics and form policy changes stay in
// lockstep with `src/config.ts`. `make check-csp` (scripts/check-csp.js) checks
// the built pages against the emitted policy.
//
// A <meta> CSP can't carry `frame-ancestors`, `report-uri`/`report-to` or
// `sandbox` (browsers ignore them there), and GitHub Pages can't set response
// headers. So the site has no clickjacking protection (no frame-ancestors or
// X-Frame-Options) and no violation reporting.

import { BETA_SIGNUP } from '../config';
import { analyticsCspOrigins, type AnalyticsConfig } from './analytics';

/** The beta sign-up forms POST to Buttondown (BETA_SIGNUP.action). */
export const BETA_SIGNUP_ORIGIN = new URL(BETA_SIGNUP.action).origin;

/** ANALYTICS from src/config.ts: Plausible's origins are derived from its URLs. */
export type CspAnalyticsConfig = AnalyticsConfig;

type SiteCspDirectiveName =
  | 'default-src'
  | 'img-src'
  | 'font-src'
  | 'object-src'
  | 'base-uri'
  | 'form-action'
  | 'connect-src';

export type SiteCspDirective = `${SiteCspDirectiveName} ${string}`;

export type SiteCspResourceEntry =
  | string
  | {
      resource: string;
      kind: 'element' | 'attribute' | 'default';
    };

export interface CspPolicy {
  directives: readonly SiteCspDirective[];
  scriptResources: readonly string[];
  styleResources: readonly SiteCspResourceEntry[];
}

export interface CspRegistrar {
  insertDirective: (directive: SiteCspDirective) => void;
  insertScriptResource: (resource: SiteCspResourceEntry) => void;
  insertStyleResource: (resource: SiteCspResourceEntry) => void;
}

/**
 * Builds the site's CSP directives and script/style sources for the configured
 * analytics provider. Astro merges these with its site-wide SHA-256 hashes for
 * inlined <script> and <style> elements.
 */
export function buildCspPolicy(analytics: CspAnalyticsConfig): CspPolicy {
  // Plausible's script origin (script-src) and event endpoint origin (connect-src),
  // from ANALYTICS.scriptSrc / eventEndpoint; none when analytics are off.
  const origins = analyticsCspOrigins(analytics);

  const directives: SiteCspDirective[] = [
    "default-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    `form-action 'self' ${BETA_SIGNUP_ORIGIN}`,
    ['connect-src', "'self'", ...origins.connect].join(' ') as SiteCspDirective,
  ];

  const scriptResources = ["'self'", ...origins.script];

  // Inline `style="..."` attributes are used for HomeHero pin coordinates,
  // press brand colour swatches, and Shiki's <pre> wrapper. Scoping
  // 'unsafe-inline' to `style-src-attr` keeps `style-src` locked to 'self'
  // plus Astro's generated SHA-256 hashes for <style> elements.
  const styleResources: SiteCspResourceEntry[] = [{ resource: "'unsafe-inline'", kind: 'attribute' }];

  return { directives, scriptResources, styleResources };
}

/**
 * Registers the site's CSP directives and sources with Astro's per-page CSP API.
 * No-ops when `csp` is undefined (for example in `astro dev`).
 */
export function applyCsp(csp: CspRegistrar | undefined, analytics: CspAnalyticsConfig): void {
  if (!csp) return;
  const policy = buildCspPolicy(analytics);
  for (const directive of policy.directives) {
    csp.insertDirective(directive);
  }
  for (const resource of policy.scriptResources) {
    csp.insertScriptResource(resource);
  }
  for (const resource of policy.styleResources) {
    csp.insertStyleResource(resource);
  }
}
