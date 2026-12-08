import { describe, expect, it } from 'vitest';
import {
  allowMatcher,
  constBlock,
  deployProblems,
  fragmentOf,
  idsIn,
  internalPathOf,
  linkKind,
  linksIn,
  markdownLinksIn,
  normalizePath,
  readStringArray,
} from './site-checks.js';

describe('normalizePath', () => {
  it('drops fragments, queries and trailing slashes', () => {
    expect(normalizePath('/help/runtime-status/#cant-delete')).toBe('/help/runtime-status');
    expect(normalizePath('/releases?channel=beta')).toBe('/releases');
    expect(normalizePath('/')).toBe('/');
    expect(normalizePath('/help/index.html')).toBe('/help');
  });
});

describe('fragmentOf', () => {
  it('returns the decoded fragment or null', () => {
    expect(fragmentOf('/help/runtime-status#cant-delete')).toBe('cant-delete');
    expect(fragmentOf('/help#')).toBeNull();
    expect(fragmentOf('/help')).toBeNull();
    expect(fragmentOf('#a%20b')).toBe('a b');
  });
});

describe('linkKind', () => {
  it('classifies links', () => {
    expect(linkKind('/help')).toBe('internal');
    expect(linkKind('#content')).toBe('same-page');
    expect(linkKind('#')).toBeNull();
    expect(linkKind('//example.com')).toBeNull();
    expect(linkKind('https://brightdigit.com')).toBeNull();
    expect(linkKind('mailto:support@stewed.app')).toBeNull();
  });
});

describe('linksIn / idsIn', () => {
  const html = `<a href="/help">Help</a><img src='/favicon.svg'><h2 id="cant-delete">x</h2><a name="old"></a>`;
  it('finds href and src values', () => {
    expect(linksIn(html).map((link) => link.value)).toEqual(['/help', '/favicon.svg']);
  });
  it('finds ids and name anchors', () => {
    expect([...idsIn(html)]).toEqual(['cant-delete', 'old']);
  });
});

describe('readStringArray', () => {
  const source = `
    // comment with '/nope'
    export const APP_HELP_URLS = [
      '/help', // trailing comment
      "/help/runtime-status#cant-delete",
    ] as const;
    export const OTHER = ['/x'];`;
  it('reads only the named array and ignores comments', () => {
    expect(readStringArray(source, 'APP_HELP_URLS')).toEqual(['/help', '/help/runtime-status#cant-delete']);
  });
  it('throws when the constant is missing', () => {
    expect(() => readStringArray(source, 'MISSING')).toThrow();
  });
  it('handles nested arrays', () => {
    expect(constBlock("export const A: X = [{ h: ['a'] }, { h: ['b'] }];", 'A')).toBe("[{ h: ['a'] }, { h: ['b'] }]");
  });
});

describe('deployProblems', () => {
  const realConfig = `export const DOWNLOAD_HOSTS = [
    { name: 'GitHub', hostnames: ['objects.githubusercontent.com'], privacyUrl: null },
  ];`;
  const sampleConfig = `// downloads.example.invalid is the sample host
    export const DOWNLOAD_HOSTS = [{ name: 'Sample', hostnames: ['downloads.example.invalid'], privacyUrl: null }];`;

  it('passes real config with no releases.json yet', () => {
    expect(deployProblems({ configSource: realConfig, releasesJson: null })).toEqual([]);
  });
  it('fails on the sample download host', () => {
    expect(deployProblems({ configSource: sampleConfig, releasesJson: null })).toHaveLength(1);
  });
  it('ignores the sample host in comments outside DOWNLOAD_HOSTS', () => {
    const config = `// downloads.example.invalid\n${realConfig}`;
    expect(deployProblems({ configSource: config, releasesJson: null })).toEqual([]);
  });
  it('fails on sample release data', () => {
    const problems = deployProblems({ configSource: realConfig, releasesJson: '{"sample": true, "releases": []}' });
    expect(problems.join('\n')).toMatch(/sample/);
  });
  it('passes real release data', () => {
    expect(deployProblems({ configSource: realConfig, releasesJson: '{"sample": false, "releases": []}' })).toEqual([]);
  });
  it('fails on invalid JSON', () => {
    expect(deployProblems({ configSource: realConfig, releasesJson: '{' })).toHaveLength(1);
  });
});

describe('allowMatcher', () => {
  it('matches exact paths, normalized', () => {
    const allowed = allowMatcher(['/press/']);
    expect(allowed('/press')).toBe(true);
    expect(allowed('/press/#kit')).toBe(true);
    expect(allowed('/pressure')).toBe(false);
  });
  it('matches prefixes ending in *', () => {
    const allowed = allowMatcher(['/releases/v*']);
    expect(allowed('/releases/v1.0.0-beta.2/')).toBe(true);
    expect(allowed('/releases')).toBe(false);
    expect(allowed('/releases/')).toBe(false);
  });
});

describe('markdownLinksIn', () => {
  it('extracts inline link URLs and skips images', () => {
    const md = [
      '- [Home](https://stewed.app/): Overview.',
      '- [Can’t delete](https://stewed.app/help/runtime-status/#cant-delete): Bundled.',
      '- [Appcast](<https://stewed.app/appcast.xml> "Feed")',
      '![Logo](https://stewed.app/og.png)',
      '- [BrightDigit](https://brightdigit.com): Developer.',
    ].join('\n');
    expect(markdownLinksIn(md)).toEqual([
      'https://stewed.app/',
      'https://stewed.app/help/runtime-status/#cant-delete',
      'https://stewed.app/appcast.xml',
      'https://brightdigit.com',
    ]);
  });
});

describe('internalPathOf', () => {
  it('converts same-origin URLs and root-relative paths to internal paths', () => {
    expect(internalPathOf('https://stewed.app', 'https://stewed.app')).toBe('/');
    expect(internalPathOf('https://stewed.app/', 'https://stewed.app')).toBe('/');
    expect(internalPathOf('https://stewed.app/help/icloud/', 'https://stewed.app/')).toBe('/help/icloud/');
    expect(internalPathOf('https://stewed.app/help/runtime-status/#cant-delete', 'https://stewed.app')).toBe(
      '/help/runtime-status/#cant-delete',
    );
    expect(internalPathOf('https://stewed.app#download', 'https://stewed.app')).toBe('/#download');
    expect(internalPathOf('/appcast.xml', 'https://stewed.app')).toBe('/appcast.xml');
  });

  it('ignores external URLs and prefix-spoofed hosts', () => {
    expect(internalPathOf('https://stewed.app.example/help', 'https://stewed.app')).toBeNull();
    expect(internalPathOf('https://brightdigit.com', 'https://stewed.app')).toBeNull();
    expect(internalPathOf('mailto:support@stewed.app', 'https://stewed.app')).toBeNull();
  });
});
