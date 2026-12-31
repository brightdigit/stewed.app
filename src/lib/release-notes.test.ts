import { describe, expect, it } from 'vitest';
import sample from './__fixtures__/releases-sample.json';
import comingSoon from './__fixtures__/releases-coming-soon.json';
import released from './__fixtures__/releases-released.json';
import {
  formatMegabytes,
  formatReleaseDate,
  isLatestRelease,
  isSafeNotesHref,
  renderReleaseNotes,
} from './release-notes';
import { deriveReleaseState, loadReleases } from './releases';

const HOSTS = [{ hostnames: ['downloads.example.invalid'] }];
const load = (json: unknown) => loadReleases(json, { downloadHosts: HOSTS });

describe('renderReleaseNotes', () => {
  it('escapes block raw HTML instead of passing it through', () => {
    const html = renderReleaseNotes('<script>alert(1)</script>\n\n<div onclick="x()">hi</div>');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('<div');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('&lt;div onclick=&quot;x()&quot;&gt;hi&lt;/div&gt;');
  });

  it('escapes inline raw HTML', () => {
    const html = renderReleaseNotes('Fixed <img src=x onerror=alert(1)> and <b>bold</b>.');
    expect(html).not.toMatch(/<img|<b>/);
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).toContain('&lt;b&gt;bold&lt;/b&gt;');
  });

  it('keeps safe links and drops unsafe ones to text', () => {
    const html = renderReleaseNotes(
      '[docs](https://stewed.app/help/install) [help](/help/icloud#why) [bad](javascript:alert(1)) [mail](mailto:support@stewed.app)',
    );
    expect(html).toContain('<a href="https://stewed.app/help/install">docs</a>');
    expect(html).toContain('<a href="/help/icloud#why">help</a>');
    expect(html).toContain('<a href="mailto:support@stewed.app">mail</a>');
    expect(html).not.toContain('javascript:');
    expect(html).toContain('bad');
  });

  it('renders images as their alt text', () => {
    const html = renderReleaseNotes('![A <screenshot>](https://example.com/a.png)');
    expect(html).not.toContain('<img');
    expect(html).toContain('A &lt;screenshot&gt;');
  });

  it('demotes headings so none is bigger than h3 by default', () => {
    const html = renderReleaseNotes('# One\n\n## Two\n\n### Three\n\n###### Six');
    expect(html).not.toMatch(/<h[12][ >]/);
    expect(html).toContain('<h3>One</h3>');
    expect(html).toContain('<h4>Two</h4>');
    expect(html).toContain('<h5>Three</h5>');
    expect(html).toContain('<h6>Six</h6>');
  });

  it('can start headings at h2 for a page whose only heading is the h1', () => {
    expect(renderReleaseNotes('# One\n\n## Two', { topHeadingLevel: 2 })).toContain('<h2>One</h2>\n<h3>Two</h3>');
  });

  it('turns New/Improved/Fixed prefixes into labels and leaves other items plain', () => {
    const html = renderReleaseNotes('- **New:** A thing.\n- **Improved:** Better.\n- **Fixed:** A bug.\n- Plain item.\n- **Note:** Not a label.');
    expect(html).toContain(
      '<li class="release-note-labelled"><span class="release-note-label release-note-label-new">New</span>A thing.</li>',
    );
    expect(html).toContain('release-note-label-improved">Improved</span>Better.');
    expect(html).toContain('release-note-label-fixed">Fixed</span>A bug.');
    expect(html).toContain('<li>Plain item.</li>');
    expect(html).toContain('<li><strong>Note:</strong> Not a label.</li>');
  });

  it('labels items in loose lists too', () => {
    const html = renderReleaseNotes('- **Fixed:** One.\n\n- **New:** Two.');
    expect(html).toContain('<li class="release-note-labelled"><span class="release-note-label release-note-label-fixed">Fixed</span><p>One.</p>');
  });

  it('renders the sample notes', () => {
    const html = renderReleaseNotes(sample.releases[0]!.notes);
    expect(html).toContain('release-note-label-fixed');
    expect(html).toContain('Sample note.');
  });
});

describe('isSafeNotesHref', () => {
  it.each([
    ['https://example.com', true],
    ['http://example.com', true],
    ['mailto:a@b.c', true],
    ['/releases', true],
    ['#cant-delete', true],
    ['//evil.example', false],
    ['javascript:alert(1)', false],
    ['data:text/html,hi', false],
    ['vbscript:x', false],
  ])('%s → %s', (href, safe) => {
    expect(isSafeNotesHref(href)).toBe(safe);
  });
});

describe('formatMegabytes', () => {
  it('uses decimal megabytes with one decimal', () => {
    expect(formatMegabytes(18_900_000)).toBe('18.9 MB');
    expect(formatMegabytes(17_750_000)).toBe('17.8 MB');
    expect(formatMegabytes(512_000)).toBe('0.5 MB');
    expect(formatMegabytes(123_400_000)).toBe('123 MB');
  });
});

describe('formatReleaseDate', () => {
  it('formats in UTC', () => {
    expect(formatReleaseDate({ date: '2026-11-06T17:00:00Z' })).toBe('November 6, 2026');
    expect(formatReleaseDate({ date: '2026-11-06T23:30:00-05:00' })).toBe('November 7, 2026');
  });
});

describe('isLatestRelease', () => {
  it('marks the latest beta in the beta state', () => {
    const releases = load(sample);
    const state = deriveReleaseState(releases);
    expect(releases.filter((r) => isLatestRelease(r, state)).map((r) => r.tag)).toEqual(['v1.0.0-beta.2']);
  });

  it('marks only the latest stable in the released state, even with a newer beta', () => {
    const releases = load(released);
    const state = deriveReleaseState(releases);
    expect(state.latestBeta).not.toBeNull();
    expect(releases.filter((r) => isLatestRelease(r, state)).map((r) => r.tag)).toEqual(['v1.0.0']);
  });

  it('marks nothing when coming soon', () => {
    const state = deriveReleaseState(load(comingSoon));
    expect(isLatestRelease({ build: 1 }, state)).toBe(false);
  });
});
