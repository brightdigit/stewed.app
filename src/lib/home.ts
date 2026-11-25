// Home page logic (WEBSITE.md §7.3, §10, §17): what the download CTA shows in each
// release state, and the SoftwareApplication JSON-LD. Pure: the release state and
// every switch come in as arguments, so tests can cover each state without
// touching src/data/releases.json.
//
// Every version and download URL here comes from the derived release state (R6.1,
// R7.1). Download buttons link straight to the named release's dmg.url (R7.4).
import { releaseVersionLabel, type Release, type ReleaseState } from './releases';

export interface HomeOptions {
  /** REPO_PUBLIC: GitHub links and “Open source” copy (§4, R4.3). */
  repoPublic: boolean;
  /** APP_REPO_URL, used only when repoPublic. */
  appRepoUrl: string;
  /** NEWS_URL, the coming-soon “Follow BrightDigit for news” link. */
  newsUrl: string;
  /** HOMEBREW.install, shown only in the released state (R7.3). */
  homebrewInstall: string;
  /** MIN_MACOS, e.g. "27". */
  minMacos: string;
}

export type CtaPrimary =
  | { kind: 'download'; label: string; sub: string; href: string }
  | { kind: 'disabled'; label: string; sub: string };

export type CtaBeside =
  | { kind: 'news'; label: string; href: string }
  | { kind: 'betaNote' }
  | { kind: 'homebrew'; command: string };

/** One item of the secondary line; links have an href. */
export interface CtaSecondaryItem {
  label: string;
  href?: string;
  /** Text before the link, e.g. “Latest beta:” (a space follows it). */
  prefix?: string;
}

export interface DownloadCtaModel {
  state: ReleaseState['state'];
  /** The “Coming soon to the Mac” chip above the name (comingSoon only). */
  showComingSoonChip: boolean;
  primary: CtaPrimary;
  beside: CtaBeside;
  /** Empty in comingSoon (§7.3 “—”). */
  secondary: CtaSecondaryItem[];
}

/** The `/releases` anchor for one release (§7.3: `/releases#{tag}`). */
export function releaseAnchor(release: Pick<Release, 'tag'>): string {
  return `/releases#${release.tag}`;
}

/** The download CTA for a release state, row by row as in WEBSITE.md §7.3. */
export function downloadCta(release: ReleaseState, options: HomeOptions): DownloadCtaModel {
  const allReleasesOnGitHub: CtaSecondaryItem[] = options.repoPublic
    ? [{ label: 'All releases on GitHub', href: `${options.appRepoUrl}/releases` }]
    : [];
  const notarized: CtaSecondaryItem = { label: 'Notarized by Apple' };
  const releaseNotes: CtaSecondaryItem = { label: 'Release notes', href: '/releases' };

  switch (release.state) {
    case 'comingSoon':
      return {
        state: 'comingSoon',
        showComingSoonChip: true,
        primary: {
          kind: 'disabled',
          label: 'Not available yet',
          sub: options.repoPublic
            ? `Free · Open source · macOS ${options.minMacos}`
            : `Free · macOS ${options.minMacos}`,
        },
        beside: { kind: 'news', label: 'Follow BrightDigit for news', href: options.newsUrl },
        secondary: [],
      };
    case 'beta':
      return {
        state: 'beta',
        showComingSoonChip: false,
        primary: {
          kind: 'download',
          label: 'Download the Beta',
          sub: `Version ${releaseVersionLabel(release.latestBeta)} · Pre-release`,
          href: release.latestBeta.dmg.url,
        },
        beside: { kind: 'betaNote' },
        secondary: [notarized, releaseNotes, ...allReleasesOnGitHub],
      };
    case 'released': {
      const latestBeta: CtaSecondaryItem[] = release.latestBeta
        ? [
            {
              prefix: 'Latest beta:',
              label: releaseVersionLabel(release.latestBeta),
              href: releaseAnchor(release.latestBeta),
            },
          ]
        : [];
      return {
        state: 'released',
        showComingSoonChip: false,
        primary: {
          kind: 'download',
          label: 'Download for Mac',
          sub: `Version ${release.latestStable.version} · Free`,
          href: release.latestStable.dmg.url,
        },
        beside: { kind: 'homebrew', command: options.homebrewInstall },
        secondary: [notarized, ...latestBeta, releaseNotes, ...allReleasesOnGitHub],
      };
    }
  }
}

export interface SchemaOptions {
  siteUrl: string;
  appName: string;
  minMacos: string;
  licenseUrl: string;
  companyName: string;
  companyUrl: string;
}

/**
 * The home page’s SoftwareApplication JSON-LD (WEBSITE.md §17). `softwareVersion`
 * and `downloadUrl` follow the hero button: the latest stable, else the latest beta
 * (as “1.0.0 beta 2”), and are omitted in comingSoon.
 */
export function softwareApplicationJsonLd(release: ReleaseState, options: SchemaOptions): Record<string, unknown> {
  const hero = release.state === 'released' ? release.latestStable : release.latestBeta;
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: options.appName,
    description: 'Safely delete old beta simulator runtimes.',
    applicationCategory: 'DeveloperApplication',
    operatingSystem: `macOS ${options.minMacos}`,
    url: options.siteUrl,
    ...(hero ? { softwareVersion: releaseVersionLabel(hero), downloadUrl: hero.dmg.url } : {}),
    license: options.licenseUrl,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    publisher: { '@type': 'Organization', name: options.companyName, url: options.companyUrl },
  };
}

/** JSON for a `<script type="application/ld+json">`, with `<` escaped so it can’t close the script. */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/** One row of the home page's IdentityList (WEBSITE.md §5.5, §10.5). */
export interface IdentityItem {
  term: string;
  value: string;
}

/**
 * The IdentityList under “What you need”: Version and Channel come from the derived
 * release state (R7.1); the rest are fixed facts. In comingSoon there's no version
 * yet, so Version reads “Not released yet” and Channel “Coming soon”.
 */
export function identityList(release: ReleaseState): IdentityItem[] {
  const version =
    release.state === 'released'
      ? release.latestStable.version
      : release.state === 'beta'
        ? releaseVersionLabel(release.latestBeta)
        : 'Not released yet';
  const channel =
    release.state === 'released'
      ? release.latestBeta
        ? 'Stable, with an optional beta'
        : 'Stable'
      : release.state === 'beta'
        ? 'Beta'
        : 'Coming soon';
  return [
    { term: 'Version', value: version },
    { term: 'Channel', value: channel },
    { term: 'Price', value: 'Free' },
    { term: 'License', value: 'MIT' },
    { term: 'Signing', value: 'Developer ID, notarized' },
    { term: 'Updates', value: 'Sparkle, optional beta channel' },
  ];
}
