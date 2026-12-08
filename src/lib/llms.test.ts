import { describe, expect, it } from 'vitest';
import { markdownLinksIn } from '../../scripts/lib/site-checks.js';
import {
  ANALYTICS,
  APP_HELP_URLS,
  APP_NAME,
  APP_REPO_URL,
  COMPANY_LEGAL_NAME,
  COMPANY_NAME,
  COMPANY_URL,
  HOMEBREW,
  MIN_MACOS,
  SITE_URL,
  SUPPORT_EMAIL,
} from '../config';
import sample from '../data/releases.json';
import comingSoon from './__fixtures__/releases-coming-soon.json';
import released from './__fixtures__/releases-released.json';
import { absolutePageUrl, orderedHelpLinks, renderLlmsTxt, type LlmsHelpArticle, type LlmsOptions } from './llms';
import { deriveReleaseState, loadReleases } from './releases';

const HOSTS = [{ hostnames: ['downloads.example.invalid'] }];
const betaState = deriveReleaseState(loadReleases(sample, { downloadHosts: HOSTS }));
const releasedWithBetaState = deriveReleaseState(loadReleases(released, { downloadHosts: HOSTS }));
const releasedOnlyStableState = deriveReleaseState(
  loadReleases(released, { downloadHosts: HOSTS }).filter((r) => r.build <= 10),
);
const comingSoonState = deriveReleaseState(loadReleases(comingSoon, { downloadHosts: HOSTS }));

const HELP_ARTICLES: LlmsHelpArticle[] = [
  { id: 'copy-and-export', title: 'Copying and exporting lists', description: 'Copy and export.', topic: 'reference', order: 2 },
  { id: 'deleting-runtimes', title: 'Deleting runtimes safely', description: 'Delete runtimes.', topic: 'runtimes', order: 2 },
  { id: 'icloud', title: 'Why Stewed needs iCloud', description: 'Public CloudKit.', topic: 'getting-started', order: 2 },
  { id: 'install', title: 'Installing and updating Stewed', description: 'Install and update.', topic: 'getting-started', order: 1 },
  { id: 'keyboard-shortcuts', title: 'Keyboard shortcuts', description: 'All shortcuts.', topic: 'reference', order: 1 },
  { id: 'release-data', title: 'Release data unavailable', description: 'Offline statuses.', topic: 'troubleshooting', order: 2 },
  { id: 'runtime-status', title: 'How runtime statuses work', description: 'Status rules.', topic: 'runtimes', order: 1 },
  { id: 'simctl-errors', title: 'When a delete fails', description: 'Fix errors.', topic: 'troubleshooting', order: 1 },
  { id: 'simulators', title: 'Managing simulators', description: 'Manage simulators.', topic: 'simulators', order: 1 },
  { id: 'xcode', title: 'Xcode and the Command Line Tools', description: 'Full Xcode needed.', topic: 'getting-started', order: 3 },
];

function makeOptions(overrides: Partial<LlmsOptions> = {}): LlmsOptions {
  return {
    appName: APP_NAME,
    siteUrl: SITE_URL,
    companyName: COMPANY_NAME,
    companyLegalName: COMPANY_LEGAL_NAME,
    companyUrl: COMPANY_URL,
    minMacos: MIN_MACOS,
    supportEmail: SUPPORT_EMAIL,
    repoPublic: false,
    appRepoUrl: APP_REPO_URL,
    homebrewInstall: HOMEBREW.install,
    analyticsProvider: ANALYTICS.provider,
    releaseState: betaState,
    helpArticles: HELP_ARTICLES,
    legal: {
      privacy: {
        title: 'Privacy Policy',
        description: 'Stewed doesn’t track you.',
      },
      terms: {
        title: 'Terms of Use',
        description: 'MIT licensed, provided as is, and deletes are permanent.',
      },
    },
    ...overrides,
  };
}

describe('absolutePageUrl', () => {
  it('formats canonical URLs for pages, files and fragments', () => {
    expect(absolutePageUrl('https://stewed.app', '/')).toBe('https://stewed.app/');
    expect(absolutePageUrl('https://stewed.app/', '/help')).toBe('https://stewed.app/help/');
    expect(absolutePageUrl('https://stewed.app', '/appcast.xml')).toBe('https://stewed.app/appcast.xml');
    expect(absolutePageUrl('https://stewed.app', '/help/runtime-status#cant-delete')).toBe(
      'https://stewed.app/help/runtime-status/#cant-delete',
    );
  });
});

describe('orderedHelpLinks', () => {
  it('groups by HELP_TOPICS, sorts by order, and includes HELP_EXTRA_LINKS', () => {
    const hrefs = orderedHelpLinks(HELP_ARTICLES).map((link) => link.href);
    expect(hrefs).toEqual([
      '/help/install',
      '/help/icloud',
      '/help/xcode',
      '/help/runtime-status',
      '/help/deleting-runtimes',
      '/help/runtime-status#cant-delete',
      '/help/simulators',
      '/help/simctl-errors',
      '/help/release-data',
      '/help/keyboard-shortcuts',
      '/help/copy-and-export',
    ]);
  });
});

describe('renderLlmsTxt: format and links', () => {
  const doc = renderLlmsTxt(makeOptions());

  it('follows the llms.txt structure (H1, blockquote, summary, H2 link sections)', () => {
    const lines = doc.split('\n');
    expect(lines[0]).toBe('# Stewed');
    expect(lines[1]).toBe('');
    expect(lines[2]).toMatch(/^> .+$/);
    expect(doc.endsWith('\n')).toBe(true);
    expect(doc).toContain('\n## Pages\n');
    expect(doc).toContain('\n## Help\n');
    expect(doc).toContain('\n## Policies & Feeds\n');
    expect(doc).toContain('\n## Optional\n');
  });

  it('links Home, Help index, every app help URL, Releases, Support, Privacy, Terms, Press and appcast', () => {
    const urls = markdownLinksIn(doc);
    for (const path of [
      '/',
      '/help',
      '/releases',
      '/support',
      '/press',
      '/privacy',
      '/terms',
      '/appcast.xml',
      ...APP_HELP_URLS,
    ]) {
      expect(urls, path).toContain(absolutePageUrl(SITE_URL, path));
    }
  });

  it('states core facts matching WEBSITE.md and avoids forbidden claims or straight quotes in prose', () => {
    expect(doc).toContain('macOS 27 or later');
    expect(doc).toContain('MIT');
    expect(doc).toContain('No analytics, no cookies');
    expect(doc).toContain('no Sparkle system profiling');
    expect(doc).toContain('Developer ID');
    expect(doc).toContain('notarized by Apple');
    expect(doc).toContain('outside the Mac App Store');
    expect(doc).toContain('public CloudKit database');
    expect(doc).toContain('Cancel as the default');
    expect(doc).toContain(SUPPORT_EMAIL);

    // Never overclaim out-of-scope v1 features or wrong contacts.
    expect(doc).not.toMatch(/Download Final Release|Move to Runtime|New Simulator|Last Booted|press@stewed\.app/i);

    // Strip inline code spans and URLs before checking prose for straight quotes/apostrophes.
    const prose = doc.replace(/`[^`]+`/g, '').replace(/https?:\/\/\S+/g, '');
    expect(prose).not.toMatch(/['"]/);
  });
});

describe('renderLlmsTxt: release states', () => {
  it('beta state names latest beta, Include beta updates, and omits Homebrew install', () => {
    const doc = renderLlmsTxt(makeOptions({ releaseState: betaState }));
    expect(doc).toContain('Currently in public beta (latest: 1.0.0 beta 2).');
    expect(doc).toContain('Stewed ▸ Settings… ▸ Include beta updates');
    expect(doc).toContain('Homebrew arrives with 1.0.');
    expect(doc).not.toContain(HOMEBREW.install);
  });

  it('released state with newer beta names stable, latest beta and Homebrew install', () => {
    const doc = renderLlmsTxt(makeOptions({ releaseState: releasedWithBetaState }));
    expect(doc).toContain('Current stable release: 1.0.0 (latest beta: 1.1.0 beta 1).');
    expect(doc).toContain(HOMEBREW.install);
    expect(doc).not.toContain('Currently in public beta');
    expect(doc).not.toContain('Homebrew arrives with 1.0.');
  });

  it('released state without newer beta omits the latest beta note', () => {
    const doc = renderLlmsTxt(makeOptions({ releaseState: releasedOnlyStableState }));
    expect(doc).toContain('Current stable release: 1.0.0.');
    expect(doc).not.toContain('latest beta:');
    expect(doc).toContain(HOMEBREW.install);
  });

  it('comingSoon state says coming soon and omits versions and Homebrew', () => {
    const doc = renderLlmsTxt(makeOptions({ releaseState: comingSoonState }));
    expect(doc).toContain('Not yet released (coming soon).');
    expect(doc).not.toContain('1.0.0');
    expect(doc).not.toContain(HOMEBREW.install);
  });
});

describe('renderLlmsTxt: REPO_PUBLIC and ANALYTICS guards', () => {
  it('omits private repository URL when REPO_PUBLIC is false (R4.3)', () => {
    const doc = renderLlmsTxt(makeOptions({ repoPublic: false }));
    expect(doc).not.toContain(APP_REPO_URL);
    expect(doc).toContain('source coming soon');
  });

  it('includes source repository URL when REPO_PUBLIC is true', () => {
    const doc = renderLlmsTxt(makeOptions({ repoPublic: true }));
    expect(doc).toContain(`[Source Code](${APP_REPO_URL})`);
    expect(doc).toContain('Free and open source under the MIT License.');
    expect(doc).not.toContain('source coming soon');
  });

  it('throws if analytics are enabled so llms.txt cannot falsely claim no analytics (R11.7)', () => {
    expect(() => renderLlmsTxt(makeOptions({ analyticsProvider: 'plausible' }))).toThrow(/ANALYTICS\.provider/);
  });
});
