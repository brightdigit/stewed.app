import { XMLParser, XMLValidator } from 'fast-xml-parser';
import { describe, expect, it } from 'vitest';
import sample from './__fixtures__/releases-sample.json';
import released from './__fixtures__/releases-released.json';
import { appcastReleases, escapeXml, renderAppcast, rfc2822, SPARKLE_NS } from './appcast';
import { loadReleases, upsertRelease, type Release } from './releases';

const HOSTS = [{ hostnames: ['downloads.example.invalid'] }];
const SITE = { siteUrl: 'https://stewed.app' };

type Item = Record<string, unknown> & {
  title: string;
  pubDate: string;
  'sparkle:version': number | string;
  'sparkle:shortVersionString': string;
  'sparkle:channel'?: string;
  'sparkle:minimumSystemVersion': number | string;
  'sparkle:releaseNotesLink': string;
  enclosure: Record<string, string>;
};

/** Parse with a real XML parser; fails the test if the XML isn’t well-formed. */
function parse(xml: string) {
  const valid = XMLValidator.validate(xml);
  expect(valid, JSON.stringify(valid)).toBe(true);
  const doc = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '',
    parseTagValue: false,
    parseAttributeValue: false,
    isArray: (name) => name === 'item',
  }).parse(xml);
  const channel = doc.rss.channel as Record<string, unknown> & { item?: Item[] };
  return { doc, channel, items: channel.item ?? [] };
}

const sampleReleases = loadReleases(sample, { downloadHosts: HOSTS });
const releasedReleases = loadReleases(released, { downloadHosts: HOSTS });

describe('renderAppcast', () => {
  it('is a well-formed RSS 2.0 document with the Sparkle namespace', () => {
    const xml = renderAppcast(sampleReleases, SITE);
    expect(xml.startsWith('<?xml version="1.0" encoding="utf-8"?>\n')).toBe(true);
    const { doc, channel } = parse(xml);
    expect(doc.rss.version).toBe('2.0');
    expect(doc.rss['xmlns:sparkle']).toBe(SPARKLE_NS);
    expect(SPARKLE_NS).toBe('http://www.andymatuschak.org/xml-namespaces/sparkle');
    expect(channel.title).toBe('Stewed');
    expect(channel.link).toBe('https://stewed.app');
    expect(channel.description).toBe('Updates for Stewed.');
    expect(channel.language).toBe('en');
  });

  it('lists both channels, newest build first, whatever the input order', () => {
    const shuffled = [releasedReleases[2]!, releasedReleases[0]!, releasedReleases[3]!, releasedReleases[1]!];
    const { items } = parse(renderAppcast(shuffled, SITE));
    expect(items.map((i) => String(i['sparkle:version']))).toEqual(['12', '10', '9', '8']);
  });

  it('puts sparkle:channel beta on betas only', () => {
    const { items } = parse(renderAppcast(releasedReleases, SITE));
    expect(items.map((i) => i['sparkle:channel'] ?? null)).toEqual(['beta', null, 'beta', 'beta']);
    expect(items[1]).not.toHaveProperty('sparkle:channel');
  });

  it('has every element and attribute of §8.2', () => {
    const { items } = parse(renderAppcast(releasedReleases, SITE));
    const [beta, stable] = items;
    expect(beta).toEqual({
      title: 'Stewed 1.1.0 beta 1',
      pubDate: 'Tue, 08 Dec 2026 17:00:00 +0000',
      'sparkle:version': '12',
      'sparkle:shortVersionString': '1.1.0',
      'sparkle:channel': 'beta',
      'sparkle:minimumSystemVersion': '27.0',
      'sparkle:releaseNotesLink': 'https://stewed.app/releases/v1.1.0-beta.1/',
      enclosure: {
        url: 'https://downloads.example.invalid/stewed/v1.1.0-beta.1/Stewed-1.1.0-beta.1.zip',
        length: '18012000',
        type: 'application/octet-stream',
        'sparkle:edSignature': releasedReleases[0]!.zip.edSignature,
      },
    });
    expect(stable!.title).toBe('Stewed 1.0.0');
    expect(stable!['sparkle:shortVersionString']).toBe('1.0.0');
    expect(stable!['sparkle:releaseNotesLink']).toBe('https://stewed.app/releases/v1.0.0/');
  });

  it('uses the zip, never the DMG, as the enclosure', () => {
    const xml = renderAppcast(releasedReleases, SITE);
    expect(xml).not.toMatch(/\.dmg/);
  });

  it('has no v1-excluded elements, tracking parameters or system profiling', () => {
    const xml = renderAppcast(releasedReleases, SITE);
    expect(xml).not.toMatch(/criticalUpdate|phasedRolloutInterval|deltas|informationalUpdate|utm_|profil/i);
  });

  it('escapes &, <, > and quotes in text and attributes', () => {
    const base = sampleReleases[0]!;
    const tricky: Release = {
      ...base,
      minimumSystemVersion: '27.0',
      zip: { ...base.zip, url: 'https://downloads.example.invalid/a.zip?x=1&y="2"&z=<3>\'' },
    };
    const xml = renderAppcast([tricky], { siteUrl: 'https://stewed.app/?a=1&b=<2>' });
    expect(xml).toContain('url="https://downloads.example.invalid/a.zip?x=1&amp;y=&quot;2&quot;&amp;z=&lt;3&gt;&apos;"');
    // A real parser decodes them back to the original values.
    const { channel, items } = parse(xml);
    expect(items[0]!.enclosure.url).toBe('https://downloads.example.invalid/a.zip?x=1&y="2"&z=<3>\'');
    expect(channel.link).toBe('https://stewed.app/?a=1&b=<2>');
    expect(items[0]!['sparkle:releaseNotesLink']).toBe('https://stewed.app/?a=1&b=<2>/releases/v1.0.0-beta.2/');
  });

  it('escapes helper covers all five XML specials', () => {
    expect(escapeXml(`&<>"'`)).toBe('&amp;&lt;&gt;&quot;&apos;');
  });

  it('renders an empty, valid channel in the comingSoon state', () => {
    const xml = renderAppcast([], SITE);
    const { channel, items } = parse(xml);
    expect(items).toEqual([]);
    expect(channel.title).toBe('Stewed');
    expect(xml).not.toContain('<item>');
  });

  it('never duplicates a republished build, and keeps every other item', () => {
    const republished = { ...releasedReleases[2]!, date: '2026-11-07T09:00:00Z' };
    // The release job replaces the entry by build (R21.4)…
    const viaUpsert = parse(renderAppcast(upsertRelease(releasedReleases, republished), SITE)).items;
    expect(viaUpsert.map((i) => String(i['sparkle:version']))).toEqual(['12', '10', '9', '8']);
    expect(viaUpsert[2]!.pubDate).toBe('Sat, 07 Nov 2026 09:00:00 +0000');
    // …and even a duplicated entry renders one item, the newest by date.
    const duplicated = parse(renderAppcast([...releasedReleases, republished], SITE)).items;
    expect(duplicated.map((i) => String(i['sparkle:version']))).toEqual(['12', '10', '9', '8']);
    expect(duplicated[2]!.pubDate).toBe('Sat, 07 Nov 2026 09:00:00 +0000');
    expect(appcastReleases([...releasedReleases, republished])).toHaveLength(4);
  });

  it('ignores a trailing slash on siteUrl', () => {
    const { items } = parse(renderAppcast(sampleReleases, { siteUrl: 'https://stewed.app/' }));
    expect(items[0]!['sparkle:releaseNotesLink']).toBe('https://stewed.app/releases/v1.0.0-beta.2/');
  });

  it('matches the committed snapshot for the sample data', async () => {
    await expect(renderAppcast(sampleReleases, SITE)).toMatchFileSnapshot('./__snapshots__/appcast.sample.xml');
  });
});

describe('rfc2822', () => {
  it('formats in UTC with +0000', () => {
    expect(rfc2822('2026-11-06T17:00:00Z')).toBe('Fri, 06 Nov 2026 17:00:00 +0000');
    expect(rfc2822('2026-11-06T12:00:00-05:00')).toBe('Fri, 06 Nov 2026 17:00:00 +0000');
  });
  it('throws on an invalid date', () => {
    expect(() => rfc2822('not a date')).toThrow(/invalid date/);
  });
});
