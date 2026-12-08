// /llms.txt rendering (WEBSITE.md §17). Pure: takes site config, derived release
// state, help articles and legal metadata, and returns Markdown following the
// llms.txt convention (H1 name, one-line blockquote summary, short description,
// and categorized link lists).
//
// Every version, release state, URL and help article is passed in rather than
// hard-coded so /llms.txt never drifts from src/config.ts, src/data/releases.json
// or the help and legal content collections.
import { HELP_EXTRA_LINKS, HELP_TOPICS, type HelpTopicId } from './help';
import { assertPrivacyMatchesAnalytics } from './legal';
import { canonicalUrl } from './paths';
import { releaseVersionLabel, type ReleaseState } from './releases';

export interface LlmsHelpArticle {
  id: string;
  title: string;
  description: string;
  topic: HelpTopicId;
  order: number;
}

export interface LlmsLegalPage {
  title: string;
  description: string;
}

export interface LlmsOptions {
  appName: string;
  siteUrl: string;
  companyName: string;
  companyLegalName: string;
  companyUrl: string;
  minMacos: string;
  supportEmail: string;
  repoPublic: boolean;
  appRepoUrl: string;
  homebrewInstall: string;
  analyticsProvider: string | null;
  releaseState: ReleaseState;
  helpArticles: readonly LlmsHelpArticle[];
  legal: {
    privacy: LlmsLegalPage;
    terms: LlmsLegalPage;
  };
}

export interface LlmsLink {
  title: string;
  href: string;
  description: string;
}

/**
 * Canonical absolute URL for a site path, preserving any `#fragment`
 * (e.g. `/help/runtime-status#cant-delete` → `https://stewed.app/help/runtime-status/#cant-delete`).
 */
export function absolutePageUrl(siteUrl: string, pathname: string): string {
  const hashIndex = pathname.indexOf('#');
  if (hashIndex === -1) return canonicalUrl(siteUrl, pathname);
  const pathPart = pathname.slice(0, hashIndex) || '/';
  const fragment = pathname.slice(hashIndex);
  return `${canonicalUrl(siteUrl, pathPart)}${fragment}`;
}

/**
 * Help links ordered the same way as /help: grouped by HELP_TOPICS, sorted by
 * `order` within each topic, with HELP_EXTRA_LINKS included in their topic.
 */
export function orderedHelpLinks(articles: readonly LlmsHelpArticle[]): LlmsLink[] {
  const sorted = [...articles].sort((a, b) => a.order - b.order);
  const links: LlmsLink[] = [];
  for (const topic of HELP_TOPICS) {
    for (const article of sorted) {
      if (article.topic === topic.id) {
        links.push({
          title: article.title,
          href: `/help/${article.id}`,
          description: article.description,
        });
      }
    }
    for (const extra of HELP_EXTRA_LINKS) {
      if (extra.topic === topic.id) {
        links.push({
          title: extra.title,
          href: extra.href,
          description: extra.description,
        });
      }
    }
  }
  return links;
}

function releaseStatusSummary(options: Pick<LlmsOptions, 'appName' | 'homebrewInstall' | 'releaseState'>): string {
  const { appName, homebrewInstall, releaseState } = options;
  switch (releaseState.state) {
    case 'beta':
      return (
        `Currently in public beta (latest: ${releaseVersionLabel(releaseState.latestBeta)}). ` +
        `To receive new betas, turn on ${appName} ▸ Settings… ▸ Include beta updates. Homebrew arrives with 1.0.`
      );
    case 'released': {
      const betaNote = releaseState.latestBeta
        ? ` (latest beta: ${releaseVersionLabel(releaseState.latestBeta)})`
        : '';
      return (
        `Current stable release: ${releaseVersionLabel(releaseState.latestStable)}${betaNote}. ` +
        `Also available via Homebrew (\`${homebrewInstall}\`; stable releases only).`
      );
    }
    case 'comingSoon':
      return 'Not yet released (coming soon).';
  }
}

function formatLinkItem(url: string, title: string, description: string): string {
  return `- [${title}](${url}): ${description}`;
}

/** Render the full /llms.txt Markdown document. */
export function renderLlmsTxt(options: LlmsOptions): string {
  assertPrivacyMatchesAnalytics(options.analyticsProvider);

  const {
    appName,
    siteUrl,
    companyName,
    companyLegalName,
    companyUrl,
    minMacos,
    supportEmail,
    repoPublic,
    appRepoUrl,
    helpArticles,
    legal,
  } = options;

  const url = (path: string) => absolutePageUrl(siteUrl, path);
  const licenseCopy = repoPublic
    ? 'Free and open source under the MIT License.'
    : 'Free, MIT-licensed (source coming soon).';
  const statusCopy = releaseStatusSummary(options);

  const pageLinks = [
    formatLinkItem(
      url('/'),
      'Home',
      `Overview, how ${appName} decides what’s safe to delete, features, requirements and download.`,
    ),
    formatLinkItem(
      url('/help'),
      `${appName} Help`,
      `How ${appName} decides what’s safe to delete, and what to do when something goes wrong.`,
    ),
    formatLinkItem(
      url('/releases'),
      'Release Notes',
      `What’s new in each version of ${appName}, stable releases and betas, with downloads.`,
    ),
    formatLinkItem(url('/support'), 'Support', `Answers to common questions about ${appName}, and how to reach us.`),
    formatLinkItem(
      url('/press'),
      'Press Kit',
      `Facts, descriptions, the app icon and screenshots for writing about ${appName}.`,
    ),
  ];

  const helpLinks = orderedHelpLinks(helpArticles).map((link) =>
    formatLinkItem(url(link.href), link.title, link.description),
  );

  const policyAndFeedLinks = [
    formatLinkItem(url('/privacy'), legal.privacy.title, legal.privacy.description),
    formatLinkItem(url('/terms'), legal.terms.title, legal.terms.description),
    formatLinkItem(
      url('/appcast.xml'),
      'Sparkle Appcast',
      `Sparkle 2 XML update feed for ${appName} (stable and beta channels).`,
    ),
  ];

  const optionalLinks = [
    ...(repoPublic
      ? [formatLinkItem(appRepoUrl, 'Source Code', `${appName}’s MIT-licensed source repository.`)]
      : []),
    formatLinkItem(companyUrl, companyName, `Developer of ${appName}.`),
  ];

  const lines = [
    `# ${appName}`,
    '',
    `> Free, MIT-licensed Mac app by ${companyName} that lists Xcode simulator runtimes and simulators and safely deletes old beta runtimes.`,
    '',
    `${appName} is a native SwiftUI app for macOS ${minMacos} or later. Every Xcode beta leaves simulator runtimes behind, several gigabytes each, counted in your Mac’s System Data. ${appName} shows which beta runtimes are superseded — meaning a newer beta or the final release of the same platform and version is already installed on your Mac — and deletes them using Xcode’s own \`xcrun simctl runtime delete\` after you confirm.`,
    '',
    `- **Safe deletion:** A beta is only marked superseded from what’s installed on your Mac, never from release data alone, and a later version never supersedes an earlier one. Every delete asks for confirmation with Cancel as the default. Runtimes bundled with Xcode and legacy runtimes are listed, never deleted. Optionally removes simulators that only the deleted runtimes could run while keeping simulators shared with remaining runtimes.`,
    `- **Requirements:** macOS ${minMacos} or later, a full copy of Xcode (Command Line Tools alone don’t include simulators), and a signed-in iCloud account (read-only access to ${companyName}’s public CloudKit database for Apple release data; ${appName} never writes to your iCloud or requests your name, email or contacts).`,
    `- **Status & distribution:** ${statusCopy} ${licenseCopy} Distributed outside the Mac App Store (signed with Developer ID and notarized by Apple, because sandboxing prevents running \`xcrun simctl\`), and updated via Sparkle.`,
    `- **Privacy:** No analytics, no cookies, no ads, no crash-reporting SDK, and no Sparkle system profiling. Runtime and simulator information stays on your Mac.`,
    `- **Contact:** ${supportEmail} (support and press), by ${companyLegalName}.`,
    '',
    '## Pages',
    '',
    ...pageLinks,
    '',
    '## Help',
    '',
    ...helpLinks,
    '',
    '## Policies & Feeds',
    '',
    ...policyAndFeedLinks,
    '',
    '## Optional',
    '',
    ...optionalLinks,
    '',
  ];

  return lines.join('\n');
}
