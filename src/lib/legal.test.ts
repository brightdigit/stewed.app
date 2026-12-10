import { describe, expect, it } from 'vitest';
import {
  assertPrivacyMatchesAnalytics,
  licenseUrl,
  privacyServices,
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
