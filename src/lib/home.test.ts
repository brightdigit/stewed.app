import { describe, expect, it } from 'vitest';
import sample from '../data/releases.json';
import comingSoon from './__fixtures__/releases-coming-soon.json';
import released from './__fixtures__/releases-released.json';
import { downloadCta, identityList, jsonLdScript, softwareApplicationJsonLd, type HomeOptions } from './home';
import { deriveReleaseState, loadReleases, type ReleaseState } from './releases';

const HOSTS = [{ hostnames: ['downloads.example.invalid'] }];
const stateOf = (json: unknown): ReleaseState => deriveReleaseState(loadReleases(json, { downloadHosts: HOSTS }));

const SOON = stateOf(comingSoon);
const BETA = stateOf(sample);
const RELEASED = stateOf(released);

const BREW = 'brew install --cask brightdigit/tap/stewed';
const options = (repoPublic: boolean): HomeOptions => ({
  repoPublic,
  appRepoUrl: 'https://github.com/brightdigit/Stewed',
  newsUrl: 'https://brightdigit.com',
  homebrewInstall: BREW,
  minMacos: '27',
});

const SCHEMA = {
  siteUrl: 'https://stewed.app',
  appName: 'Stewed',
  minMacos: '27',
  licenseUrl: 'https://opensource.org/license/mit',
  companyName: 'BrightDigit',
  companyUrl: 'https://brightdigit.com',
};

/** Every href and text in a CTA model, flattened, for “never mentions” checks. */
const flatten = (value: unknown): string => JSON.stringify(value);

describe('downloadCta (WEBSITE.md §7.3)', () => {
  it('fixtures cover all three states', () => {
    expect([SOON.state, BETA.state, RELEASED.state]).toEqual(['comingSoon', 'beta', 'released']);
  });

  describe('comingSoon', () => {
    it('shows the chip, a disabled button and the news link, and no secondary line', () => {
      const cta = downloadCta(SOON, options(false));
      expect(cta.showComingSoonChip).toBe(true);
      expect(cta.primary).toEqual({ kind: 'disabled', label: 'Not available yet', sub: 'Free · macOS 27' });
      expect(cta.beside).toEqual({ kind: 'news', label: 'Follow BrightDigit for news', href: 'https://brightdigit.com' });
      expect(cta.secondary).toEqual([]);
    });

    it('says “Open source” only when the repo is public', () => {
      expect(downloadCta(SOON, options(true)).primary.sub).toBe('Free · Open source · macOS 27');
    });
  });

  describe('beta', () => {
    const cta = downloadCta(BETA, options(false));
    const latestBeta = BETA.latestBeta!;

    it('downloads the latest beta’s DMG', () => {
      expect(cta.showComingSoonChip).toBe(false);
      expect(cta.primary).toEqual({
        kind: 'download',
        label: 'Download the Beta',
        sub: 'Version 1.0.0 beta 2 · Pre-release',
        href: latestBeta.dmg.url,
      });
    });

    it('shows the Include beta updates note, never Homebrew (R7.2, R7.3)', () => {
      expect(cta.beside).toEqual({ kind: 'betaNote' });
      expect(flatten(cta)).not.toContain('brew');
      expect(flatten(downloadCta(BETA, options(true)))).not.toContain('brew');
    });

    it('never implies a stable build exists', () => {
      expect(flatten(cta)).not.toMatch(/Download for Mac|Latest beta/);
    });

    it('secondary line: Notarized · Release notes, plus GitHub only when public', () => {
      expect(cta.secondary).toEqual([{ label: 'Notarized by Apple' }, { label: 'Release notes', href: '/releases' }]);
      expect(downloadCta(BETA, options(true)).secondary.at(-1)).toEqual({
        label: 'All releases on GitHub',
        href: 'https://github.com/brightdigit/Stewed/releases',
      });
    });
  });

  describe('released', () => {
    const cta = downloadCta(RELEASED, options(false));

    it('downloads the latest stable’s DMG and shows the Homebrew command', () => {
      expect(cta.primary).toEqual({
        kind: 'download',
        label: 'Download for Mac',
        sub: 'Version 1.0.0 · Free',
        href: RELEASED.latestStable!.dmg.url,
      });
      expect(cta.beside).toEqual({ kind: 'homebrew', command: BREW });
    });

    it('links the newer beta on /releases by tag', () => {
      expect(cta.secondary).toEqual([
        { label: 'Notarized by Apple' },
        { prefix: 'Latest beta:', label: '1.1.0 beta 1', href: '/releases#v1.1.0-beta.1' },
        { label: 'Release notes', href: '/releases' },
      ]);
    });

    it('omits “Latest beta” when no beta is newer than the stable', () => {
      const noNewerBeta = deriveReleaseState(RELEASED.latestStable ? [RELEASED.latestStable] : []);
      expect(flatten(downloadCta(noNewerBeta, options(false)).secondary)).not.toContain('Latest beta');
    });

    it('never links GitHub when the repo is private (R4.3)', () => {
      for (const state of [SOON, BETA, RELEASED]) {
        expect(flatten(downloadCta(state, options(false)))).not.toContain('github.com');
      }
    });
  });
});

describe('softwareApplicationJsonLd (WEBSITE.md §17)', () => {
  it('has the fixed fields', () => {
    const json = softwareApplicationJsonLd(BETA, SCHEMA);
    expect(json).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'Stewed',
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'macOS 27',
      url: 'https://stewed.app',
      license: 'https://opensource.org/license/mit',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@type': 'Organization', name: 'BrightDigit', url: 'https://brightdigit.com' },
    });
  });

  it('omits version and download in comingSoon', () => {
    const json = softwareApplicationJsonLd(SOON, SCHEMA);
    expect(json).not.toHaveProperty('softwareVersion');
    expect(json).not.toHaveProperty('downloadUrl');
  });

  it('uses the latest beta in the beta state', () => {
    expect(softwareApplicationJsonLd(BETA, SCHEMA)).toMatchObject({
      softwareVersion: '1.0.0 beta 2',
      downloadUrl: BETA.latestBeta!.dmg.url,
    });
  });

  it('uses the latest stable (the hero button) once released', () => {
    expect(softwareApplicationJsonLd(RELEASED, SCHEMA)).toMatchObject({
      softwareVersion: '1.0.0',
      downloadUrl: RELEASED.latestStable!.dmg.url,
    });
  });
});

describe('jsonLdScript', () => {
  it('escapes < so the data can’t close the script element', () => {
    expect(jsonLdScript({ a: '</script>' })).toBe('{"a":"\\u003c/script>"}');
  });
});

describe('identityList (WEBSITE.md §5.5, §10.5)', () => {
  const asMap = (state: ReleaseState) => Object.fromEntries(identityList(state).map((item) => [item.term, item.value]));

  it('lists the six facts in order', () => {
    expect(identityList(BETA).map((item) => item.term)).toEqual([
      'Version',
      'Channel',
      'Price',
      'License',
      'Signing',
      'Updates',
    ]);
  });

  it('reads Version and Channel from the derived state, never hard-coded', () => {
    expect(asMap(BETA)).toMatchObject({ Version: '1.0.0 beta 2', Channel: 'Beta' });
    expect(asMap(RELEASED).Version).toBe(RELEASED.latestStable!.version);
    expect(asMap(RELEASED).Channel).toBe(RELEASED.latestBeta ? 'Stable, with an optional beta' : 'Stable');
    expect(asMap(SOON)).toMatchObject({ Version: 'Not released yet', Channel: 'Coming soon' });
  });

  it('keeps the fixed facts', () => {
    expect(asMap(BETA)).toMatchObject({
      Price: 'Free',
      License: 'MIT',
      Signing: 'Developer ID, notarized',
      Updates: 'Sparkle, optional beta channel',
    });
  });
});
