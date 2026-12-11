import { describe, expect, it } from 'vitest';
import {
  allowMatcher,
  constBlock,
  deployProblems,
  fragmentOf,
  idsIn,
  linkKind,
  linksIn,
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
  it('fails on sample release data with no build to check', () => {
    const problems = deployProblems({ configSource: realConfig, releasesJson: '{"sample": true, "releases": []}' });
    expect(problems.join('\n')).toMatch(/HIDE_SAMPLE_RELEASES/);
  });

  describe('sample data hidden from the build (pre-launch)', () => {
    const sampleJson = JSON.stringify({
      sample: true,
      releases: [{ tag: 'v1.0.0-beta.2', dmg: { url: 'https://downloads.example.invalid/a.dmg' } }],
    });
    const cleanDist = [
      { path: 'index.html', text: '<p>Coming soon to the Mac</p>' },
      { path: 'releases/index.html', text: '<p>No releases yet.</p>' },
      { path: 'appcast.xml', text: '<rss><channel><title>Stewed</title></channel></rss>' },
    ];
    const check = (distFiles) => deployProblems({ configSource: sampleConfig, releasesJson: sampleJson, distFiles });

    it('passes a clean build, even with the sample host still in DOWNLOAD_HOSTS', () => {
      expect(check(cleanDist)).toEqual([]);
    });
    it('fails when a built file mentions the sample host', () => {
      const dist = [...cleanDist, { path: 'privacy/index.html', text: 'downloads.example.invalid' }];
      expect(check(dist).join('\n')).toMatch(/privacy\/index\.html/);
    });
    it('fails on a page for a sample release', () => {
      const dist = [...cleanDist, { path: 'releases/v1.0.0-beta.2/index.html', text: '<p>notes</p>' }];
      expect(check(dist).join('\n')).toMatch(/v1\.0\.0-beta\.2/);
    });
    it('fails when the appcast has items', () => {
      const dist = cleanDist.map((f) =>
        f.path === 'appcast.xml' ? { ...f, text: '<rss><channel><item><title>x</title></item></channel></rss>' } : f,
      );
      expect(check(dist).join('\n')).toMatch(/appcast/);
    });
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
