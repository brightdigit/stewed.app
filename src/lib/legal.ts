// Pure helpers for the privacy and terms pages (WEBSITE.md §11–12). The pages read
// config values through these so the copy always matches DOWNLOAD_HOSTS, ANALYTICS
// and REPO_PUBLIC.

import { BETA_SIGNUP, GITHUB_PRIVACY_URL } from '../config';

export interface DownloadHost {
  name: string;
  hostnames: string[];
  privacyUrl: string | null;
}

export interface ServiceRow {
  name: string;
  /** Privacy policy or statement for the service, when there is one. */
  privacyUrl: string | null;
  usedFor: string;
}

export const APPLE_PRIVACY_URL = 'https://www.apple.com/legal/privacy/';
// Lives in config.ts so src/lib stays free of GitHub URLs (guard test in releases.test.ts).
export { GITHUB_PRIVACY_URL } from '../config';
export const HOMEBREW_ANALYTICS_URL = 'https://docs.brew.sh/Analytics';
export const SPARKLE_URL = 'https://sparkle-project.org';

/** True when a download host is GitHub itself, so its row merges with the hosting row (R11.4). */
export function isGitHubHost(host: DownloadHost): boolean {
  return host.name.trim().toLowerCase() === 'github';
}

/**
 * The “Services involved” table (§11.2): Apple iCloud, GitHub (hosting), one row per
 * download host (merged into GitHub's row when the host is GitHub), Buttondown (the
 * beta waitlist form), then Homebrew.
 */
export function privacyServices(hosts: ReadonlyArray<DownloadHost>): ServiceRow[] {
  const githubHostsDownloads = hosts.some(isGitHubHost);
  const rows: ServiceRow[] = [
    {
      name: 'Apple iCloud (CloudKit)',
      privacyUrl: APPLE_PRIVACY_URL,
      usedFor: 'Reading public release data. Account status check.',
    },
    {
      name: 'GitHub',
      privacyUrl: GITHUB_PRIVACY_URL,
      usedFor: githubHostsDownloads
        ? 'Hosting this website, the update feed and the downloads.'
        : 'Hosting this website and the update feed.',
    },
  ];
  for (const host of hosts) {
    if (isGitHubHost(host)) continue;
    rows.push({ name: host.name, privacyUrl: host.privacyUrl, usedFor: 'Hosting the downloads and updates.' });
  }
  rows.push({
    name: BETA_SIGNUP.serviceName,
    privacyUrl: BETA_SIGNUP.privacyUrl,
    usedFor: 'Only if you join the beta waitlist: your email address, on BrightDigit’s newsletter list.',
  });
  rows.push({
    name: 'Homebrew',
    privacyUrl: HOMEBREW_ANALYTICS_URL,
    usedFor: 'Only if you install Stewed with Homebrew.',
  });
  return rows;
}

/**
 * The MIT licence the terms link to (§12): the repo's LICENSE once the repo is
 * public, otherwise the standard MIT text.
 */
export function licenseUrl(repoPublic: boolean, appRepoUrl: string, mitLicenseUrl: string): string {
  return repoPublic ? `${appRepoUrl}/blob/main/LICENSE` : mitLicenseUrl;
}

/**
 * The privacy page says the site has no analytics (R11.1). Turning analytics on
 * without rewriting that page would make it false, so the build stops (R11.7).
 */
export function assertPrivacyMatchesAnalytics(provider: string | null): void {
  if (provider !== null) {
    throw new Error(
      `ANALYTICS.provider is “${provider}”, but the privacy page says stewed.app has no analytics. ` +
        'Update src/content/legal/privacy.mdx (and this check) in the same PR.',
    );
  }
}
