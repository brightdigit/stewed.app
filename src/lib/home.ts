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
  /** RELEASES_REPO_URL (where the GitHub Releases live), used only when repoPublic. */
  releasesRepoUrl: string;
  /** HOMEBREW.install, shown only in the released state (R7.3). */
  homebrewInstall: string;
  /** MIN_MACOS, e.g. "27". */
  minMacos: string;
  /** BETA_SIGNUP: the Buttondown waitlist form's action and tags (comingSoon and beta). */
  betaSignup: { action: string; tags: readonly string[] };
}

export type CtaPrimary =
  | { kind: 'download'; label: string; sub: string; href: string; channel: 'stable'; version: string }
  | { kind: 'betaSignup'; label: string; sub: string; action: string; tags: readonly string[] }
  | { kind: 'disabled'; label: string; sub: string };

export type CtaBeside =
  | { kind: 'betaSignup'; label: string; action: string; tags: readonly string[] }
  | { kind: 'none' }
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
    ? [{ label: 'All releases on GitHub', href: `${options.releasesRepoUrl}/releases` }]
    : [];
  const releaseNotes: CtaSecondaryItem = { label: 'Release notes', href: '/releases' };
  const waitlist = {
    label: 'Join the Waitlist',
    action: options.betaSignup.action,
    tags: [...options.betaSignup.tags],
  };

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
        beside: { kind: 'betaSignup', ...waitlist },
        secondary: [],
      };
    case 'beta':
      return {
        state: 'beta',
        showComingSoonChip: false,
        primary: {
          kind: 'betaSignup',
          ...waitlist,
          sub: `Version ${releaseVersionLabel(release.latestBeta)} · Free pre-release`,
        },
        beside: { kind: 'none' },
        secondary: [releaseNotes, ...allReleasesOnGitHub],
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
          channel: 'stable',
          version: release.latestStable.version,
        },
        beside: { kind: 'homebrew', command: options.homebrewInstall },
        secondary: [...latestBeta, releaseNotes, ...allReleasesOnGitHub],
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
