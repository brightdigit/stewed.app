import { describe, expect, it } from 'vitest';
import { ANALYTICS, BETA_SIGNUP } from '../config';
import { applyCsp, BETA_SIGNUP_ORIGIN, buildCspPolicy, PLAUSIBLE_ORIGIN, type CspRegistrar } from './csp';

describe('buildCspPolicy', () => {
  it('emits the baseline directives without analytics when provider is null', () => {
    const policy = buildCspPolicy({ provider: null, domain: 'stewed.app' });

    expect(policy.directives).toEqual([
      "default-src 'self'",
      "img-src 'self' data:",
      "font-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      `form-action 'self' ${BETA_SIGNUP_ORIGIN}`,
      "connect-src 'self'",
    ]);
    expect(policy.scriptResources).toEqual(["'self'"]);
    expect(policy.scriptResources).not.toContain("'unsafe-inline'");
    expect(policy.scriptResources).not.toContain(PLAUSIBLE_ORIGIN);
    expect(policy.directives.join('; ')).not.toContain(PLAUSIBLE_ORIGIN);
    expect(policy.styleResources).toEqual([{ resource: "'unsafe-inline'", kind: 'attribute' }]);
  });

  it('adds plausible.io to script-src and connect-src when provider is plausible', () => {
    const policy = buildCspPolicy({ provider: 'plausible', domain: 'stewed.app' });

    expect(policy.directives).toEqual([
      "default-src 'self'",
      "img-src 'self' data:",
      "font-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      `form-action 'self' ${BETA_SIGNUP_ORIGIN}`,
      `connect-src 'self' ${PLAUSIBLE_ORIGIN}`,
    ]);
    expect(policy.scriptResources).toEqual(["'self'", PLAUSIBLE_ORIGIN]);
    expect(policy.scriptResources).not.toContain("'unsafe-inline'");
    expect(policy.styleResources).toEqual([{ resource: "'unsafe-inline'", kind: 'attribute' }]);
  });

  it('keeps analytics off in the default site config', () => {
    expect(ANALYTICS.provider).toBeNull();
    const policy = buildCspPolicy(ANALYTICS);
    expect(policy.scriptResources).toEqual(["'self'"]);
    expect(policy.directives).toContain("connect-src 'self'");
  });

  it('allows the beta sign-up form origin from config in form-action', () => {
    expect(BETA_SIGNUP_ORIGIN).toBe(new URL(BETA_SIGNUP.action).origin);
    expect(BETA_SIGNUP_ORIGIN).toBe('https://buttondown.com');
    const policy = buildCspPolicy({ provider: null, domain: 'stewed.app' });
    expect(policy.directives).toContain(`form-action 'self' ${BETA_SIGNUP_ORIGIN}`);
  });

  it('omits directives that browsers ignore in <meta> CSP tags', () => {
    const policy = buildCspPolicy({ provider: null, domain: 'stewed.app' });
    const joined = policy.directives.join('; ');
    expect(joined).not.toContain('frame-ancestors');
    expect(joined).not.toContain('report-uri');
    expect(joined).not.toContain('sandbox');
  });
});

describe('applyCsp', () => {
  function recorder() {
    const directives: string[] = [];
    const scriptResources: unknown[] = [];
    const styleResources: unknown[] = [];
    const registrar: CspRegistrar = {
      insertDirective: (d) => directives.push(d),
      insertScriptResource: (r) => scriptResources.push(r),
      insertStyleResource: (r) => styleResources.push(r),
    };
    return { registrar, directives, scriptResources, styleResources };
  }

  it('registers all directives, script resources and style resources when provider is null', () => {
    const rec = recorder();
    applyCsp(rec.registrar, { provider: null, domain: 'stewed.app' });

    expect(rec.directives).toEqual([
      "default-src 'self'",
      "img-src 'self' data:",
      "font-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      `form-action 'self' ${BETA_SIGNUP_ORIGIN}`,
      "connect-src 'self'",
    ]);
    expect(rec.scriptResources).toEqual(["'self'"]);
    expect(rec.styleResources).toEqual([{ resource: "'unsafe-inline'", kind: 'attribute' }]);
  });

  it('registers plausible.io in script and connect sources when provider is plausible', () => {
    const rec = recorder();
    applyCsp(rec.registrar, { provider: 'plausible', domain: 'stewed.app' });

    expect(rec.directives).toContain(`connect-src 'self' ${PLAUSIBLE_ORIGIN}`);
    expect(rec.scriptResources).toEqual(["'self'", PLAUSIBLE_ORIGIN]);
    expect(rec.styleResources).toEqual([{ resource: "'unsafe-inline'", kind: 'attribute' }]);
  });

  it('no-ops safely when Astro.csp is undefined (e.g. dev mode)', () => {
    expect(() => applyCsp(undefined, { provider: null, domain: 'stewed.app' })).not.toThrow();
  });
});
