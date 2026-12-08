// Content-Security-Policy configuration (issue #33).
//
// Astro 7's `security.csp` emits `<meta http-equiv="content-security-policy">`
// with per-page SHA-256 hashes for every Astro-inlined <script> and <style>.
// BaseHead registers the site's directives and sources through `applyCsp(Astro.csp, ANALYTICS)`
// so analytics policy changes stay in lockstep with `src/config.ts`.

export const PLAUSIBLE_ORIGIN = 'https://plausible.io';

export interface CspAnalyticsConfig {
  provider: null | 'plausible';
  domain: string;
}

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
 * analytics provider. Astro merges these with per-page SHA-256 hashes for its
 * inlined <script> and <style> elements.
 */
export function buildCspPolicy(analytics: CspAnalyticsConfig): CspPolicy {
  const plausible = analytics.provider === 'plausible';

  const directives: SiteCspDirective[] = [
    "default-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    plausible ? `connect-src 'self' ${PLAUSIBLE_ORIGIN}` : "connect-src 'self'",
  ];

  const scriptResources = plausible ? ["'self'", PLAUSIBLE_ORIGIN] : ["'self'"];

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
