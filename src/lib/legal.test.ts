import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  assertPrivacyDescribesSignup,
  assertPrivacyMatchesAnalytics,
  licenseUrl,
  privacyServices,
  tagList,
  type DownloadHost,
} from './legal';
import { APP_REPO_URL, BETA_SIGNUP, DOWNLOAD_HOSTS, MIT_LICENSE_URL } from '../config';

const cdn: DownloadHost = { name: 'Example CDN', hostnames: ['cdn.example.com'], privacyUrl: 'https://example.com/p' };
const github: DownloadHost = {
  name: 'GitHub',
  hostnames: ['objects.githubusercontent.com', 'release-assets.githubusercontent.com'],
  privacyUrl: 'https://docs.github.com/privacy',
};

describe('privacyServices', () => {
  it('lists iCloud, GitHub hosting, each download host, Buttondown and Homebrew', () => {
    const rows = privacyServices([cdn]);
    expect(rows.map((r) => r.name)).toEqual(['Apple iCloud (CloudKit)', 'GitHub', 'Example CDN', 'Buttondown', 'Homebrew']);
    expect(rows[1]?.usedFor).toBe('Hosting this website and the update feed.');
    expect(rows[2]?.privacyUrl).toBe('https://example.com/p');
  });

  it('merges a GitHub download host into the GitHub row', () => {
    const rows = privacyServices([github]);
    expect(rows.map((r) => r.name)).toEqual(['Apple iCloud (CloudKit)', 'GitHub', 'Buttondown', 'Homebrew']);
    expect(rows[1]?.usedFor).toBe('Hosting this website, the update feed and the downloads.');
  });

  it('names every configured download host', () => {
    const names = privacyServices(DOWNLOAD_HOSTS).map((r) => r.name);
    for (const host of DOWNLOAD_HOSTS) {
      expect(host.name.toLowerCase() === 'github' || names.includes(host.name)).toBe(true);
    }
  });

  it('names the beta waitlist form’s service, so the banner form never goes unlisted (R11.7)', () => {
    const row = privacyServices([]).find((r) => r.name === BETA_SIGNUP.serviceName);
    expect(row?.privacyUrl).toBe(BETA_SIGNUP.privacyUrl);
    for (const tag of BETA_SIGNUP.tags) expect(row?.usedFor).toContain(`“${tag}”`);
  });
});

describe('licenseUrl', () => {
  it('links the repo LICENSE only when the repo is public', () => {
    expect(licenseUrl(true, APP_REPO_URL, MIT_LICENSE_URL)).toBe(`${APP_REPO_URL}/blob/main/LICENSE`);
    expect(licenseUrl(false, APP_REPO_URL, MIT_LICENSE_URL)).toBe(MIT_LICENSE_URL);
  });
});

describe('assertPrivacyMatchesAnalytics', () => {
  it('passes with analytics off and fails with them on', () => {
    expect(() => assertPrivacyMatchesAnalytics(null)).not.toThrow();
    expect(() => assertPrivacyMatchesAnalytics('plausible')).toThrow(/privacy/);
  });
});

describe('tagList', () => {
  it('quotes and joins tags for prose', () => {
    expect(tagList(['a'])).toBe('“a”');
    expect(tagList(['a', 'b'])).toBe('“a” and “b”');
    expect(tagList(['a', 'b', 'c'])).toBe('“a”, “b” and “c”');
  });
});

describe('assertPrivacyDescribesSignup (R11.7)', () => {
  const ok = 'Sent to {BETA_SIGNUP.serviceName}, tagged {tagList(BETA_SIGNUP.tags)}. <a href={BETA_SIGNUP.privacyUrl}>Policy</a>. See `stewed.app/appcast.xml`.';

  it('passes for the real privacy page', () => {
    const body = readFileSync(new URL('../content/legal/privacy.mdx', import.meta.url), 'utf8');
    expect(() => assertPrivacyDescribesSignup(body, BETA_SIGNUP.tags)).not.toThrow();
  });

  it('passes when the service, policy and tags come from config', () => {
    expect(() => assertPrivacyDescribesSignup(ok, ['stewed', 'stewed-beta-261210'])).not.toThrow();
  });

  it('fails when the page doesn’t render the tags or service from config', () => {
    expect(() => assertPrivacyDescribesSignup(ok.replace('BETA_SIGNUP.tags', 'x'), ['stewed'])).toThrow(/BETA_SIGNUP\.tags/);
    expect(() => assertPrivacyDescribesSignup('No form here.', ['stewed'])).toThrow(/serviceName/);
  });

  it('fails when a tag is typed by hand', () => {
    expect(() => assertPrivacyDescribesSignup(`${ok} Tagged \`stewed-beta-261210\`.`, ['stewed', 'stewed-beta-261210'])).toThrow(
      /stewed-beta-261210/,
    );
    expect(() => assertPrivacyDescribesSignup(`${ok} Tagged “stewed”.`, ['stewed'])).toThrow(/hand-types/);
  });
});
