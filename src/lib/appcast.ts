// Sparkle 2 appcast rendering (WEBSITE.md §8). Pure: takes releases, returns XML.
//
// One <item> per release, both channels, newest build first. Betas carry
// <sparkle:channel>beta</sparkle:channel>; stable items have no channel element
// (Sparkle’s default channel). The enclosure is the zip. Element names follow
// Sparkle’s “Publishing an update” documentation: sparkle:version and
// sparkle:shortVersionString are top-level item elements, and the EdDSA signature is
// the enclosure’s sparkle:edSignature attribute.
import { APP_NAME } from '../config';
import { releaseNotesPath, releaseTitle, type Release } from './releases';

export const SPARKLE_NS = 'http://www.andymatuschak.org/xml-namespaces/sparkle';

export interface AppcastOptions {
  /** The site origin, e.g. https://stewed.app (a trailing slash is ignored). */
  siteUrl: string;
}

/** Escape text for an XML element or a double-quoted attribute. */
export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** RFC 2822 date in UTC, e.g. “Fri, 06 Nov 2026 17:00:00 +0000”. */
export function rfc2822(date: string): string {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) throw new Error(`appcast: invalid date ${JSON.stringify(date)}`);
  return parsed.toUTCString().replace(/GMT$/, '+0000');
}

/**
 * One item per build, newest build first. If the same build appears more than once
 * (validated data never does), the entry with the latest date wins, so a
 * republished build replaces only its own item (R8.6).
 */
export function appcastReleases(releases: readonly Release[]): Release[] {
  const byBuild = new Map<number, Release>();
  for (const release of releases) {
    const current = byBuild.get(release.build);
    if (current === undefined || Date.parse(release.date) >= Date.parse(current.date)) {
      byBuild.set(release.build, release);
    }
  }
  return [...byBuild.values()].sort((a, b) => b.build - a.build);
}

function renderItem(release: Release, siteUrl: string): string {
  const lines = [
    '    <item>',
    `      <title>${escapeXml(releaseTitle(release))}</title>`,
    `      <pubDate>${rfc2822(release.date)}</pubDate>`,
    `      <sparkle:version>${release.build}</sparkle:version>`,
    `      <sparkle:shortVersionString>${escapeXml(release.version)}</sparkle:shortVersionString>`,
  ];
  if (release.channel === 'beta') lines.push('      <sparkle:channel>beta</sparkle:channel>');
  lines.push(
    `      <sparkle:minimumSystemVersion>${escapeXml(release.minimumSystemVersion)}</sparkle:minimumSystemVersion>`,
    `      <sparkle:releaseNotesLink>${escapeXml(siteUrl + releaseNotesPath(release))}</sparkle:releaseNotesLink>`,
    `      <enclosure url="${escapeXml(release.zip.url)}"`,
    `                 length="${release.zip.length}"`,
    '                 type="application/octet-stream"',
    `                 sparkle:edSignature="${escapeXml(release.zip.edSignature)}"/>`,
    '    </item>',
  );
  return lines.join('\n');
}

/** The whole /appcast.xml document. With no releases it’s a valid, empty channel. */
export function renderAppcast(releases: readonly Release[], options: AppcastOptions): string {
  const siteUrl = options.siteUrl.replace(/\/+$/, '');
  const items = appcastReleases(releases).map((release) => renderItem(release, siteUrl));
  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    `<rss version="2.0" xmlns:sparkle="${SPARKLE_NS}" xmlns:dc="http://purl.org/dc/elements/1.1/">`,
    '  <channel>',
    `    <title>${escapeXml(APP_NAME)}</title>`,
    `    <link>${escapeXml(siteUrl)}</link>`,
    `    <description>Updates for ${escapeXml(APP_NAME)}.</description>`,
    '    <language>en</language>',
    ...items,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
}
