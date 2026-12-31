import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DOWNLOAD_HOSTS } from '../config';
import committed from '../data/releases.json';
import sample from './__fixtures__/releases-sample.json';
import comingSoon from './__fixtures__/releases-coming-soon.json';
import released from './__fixtures__/releases-released.json';
import {
  deriveReleaseState,
  getReleaseState,
  getReleases,
  loadReleases,
  publishedDownloadHosts,
  ReleasesError,
  sampleHidden,
  releaseNotesPath,
  releaseTitle,
  releaseVersionLabel,
  upsertRelease,
  type Release,
} from './releases';

const HOSTS = [{ hostnames: ['downloads.example.invalid'] }];
const SIG = 'U0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUA==';

/** A valid release; override fields to make it invalid. */
function entry(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const beta = (overrides.betaNumber as number | undefined) ?? 1;
  const version = (overrides.version as string | undefined) ?? '1.0.0';
  const tag = overrides.channel === 'stable' ? `v${version}` : `v${version}-beta.${beta}`;
  const base: Record<string, unknown> = {
    version,
    build: 8,
    channel: 'beta',
    betaNumber: beta,
    tag,
    date: '2026-11-03T17:00:00Z',
    minimumSystemVersion: '27.0',
    dmg: { url: `https://downloads.example.invalid/${tag}.dmg`, length: 100 },
    zip: { url: `https://downloads.example.invalid/${tag}.zip`, length: 90, edSignature: SIG },
    notes: '- **New:** Something.',
  };
  if (overrides.channel === 'stable' && !('betaNumber' in overrides)) delete base.betaNumber;
  return { ...base, ...overrides };
}

function stable(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const e = entry({ channel: 'stable', ...overrides });
  if (!('betaNumber' in overrides)) delete e.betaNumber;
  return e;
}

const load = (releases: unknown[], extra: Record<string, unknown> = {}) =>
  loadReleases({ sample: false, releases, ...extra }, { downloadHosts: HOSTS });

/** The ReleasesError lines for invalid data. */
function problems(releases: unknown[], extra: Record<string, unknown> = {}): string[] {
  try {
    load(releases, extra);
  } catch (error) {
    if (error instanceof ReleasesError) return error.issues;
    throw error;
  }
  throw new Error('expected loadReleases to throw');
}

describe('loadReleases: the committed data', () => {
  it('accepts the sample file (§6.5), which is beta-only, marked sample, on the sample host', () => {
    const releases = loadReleases(sample, { downloadHosts: HOSTS });
    expect(sample.sample).toBe(true);
    expect(releases.map((r) => r.tag)).toEqual(['v1.0.0-beta.2', 'v1.0.0-beta.1']);
    expect(releases.every((r) => r.channel === 'beta')).toBe(true);
    expect(releases.every((r) => new URL(r.dmg.url).hostname === 'downloads.example.invalid')).toBe(true);
  });

  it('accepts the fixtures', () => {
    expect(load(released.releases)).toHaveLength(4);
    expect(load(comingSoon.releases)).toEqual([]);
  });

  it('getReleases() reads src/data/releases.json with DOWNLOAD_HOSTS from src/config.ts', () => {
    const expected = loadReleases(committed, {
      downloadHosts: DOWNLOAD_HOSTS,
      hideSample: sampleHidden(),
    });
    const releases = getReleases();
    const builds = releases.map((r) => r.build);
    expect(releases).toEqual(expected);
    expect(builds).toEqual([...builds].sort((a, b) => b - a));
    expect(getReleaseState()).toEqual(deriveReleaseState(expected));
  });

  it('sorts by build, newest first, whatever the file order or dates', () => {
    const releases = load([
      entry({ build: 8, betaNumber: 1, date: '2026-12-01T00:00:00Z' }),
      stable({ build: 10, date: '2026-11-01T00:00:00Z' }),
      entry({ build: 9, betaNumber: 2 }),
    ]);
    expect(releases.map((r) => r.build)).toEqual([10, 9, 8]);
  });

  it('accepts an optional $schema, an optional notesUrl and a numeric offset in date', () => {
    expect(
      load([entry({ notesUrl: 'https://example.com/notes', date: '2026-11-03T12:00:00-05:00' })], {
        $schema: './releases.schema.json',
      }),
    ).toHaveLength(1);
  });
});

describe('hiding the sample data for the pre-launch deploy (R4.2)', () => {
  it('hideSample drops sample data, so the site is in the comingSoon state', () => {
    const releases = loadReleases(sample, { downloadHosts: HOSTS, hideSample: true });
    expect(releases).toEqual([]);
    expect(deriveReleaseState(releases).state).toBe('comingSoon');
  });
  it('hideSample leaves real data alone', () => {
    const real = { ...released, sample: false };
    expect(loadReleases(real, { downloadHosts: HOSTS, hideSample: true })).toHaveLength(released.releases.length);
  });
  it('still validates sample data before hiding it', () => {
    const broken = { ...sample, releases: [{ ...sample.releases[0], build: -1 }] };
    expect(() => loadReleases(broken, { downloadHosts: HOSTS, hideSample: true })).toThrow(ReleasesError);
  });
  it('sampleHidden needs HIDE_SAMPLE_RELEASES=1 and sample data', () => {
    expect(sampleHidden({ HIDE_SAMPLE_RELEASES: '1' }, { sample: true })).toBe(true);
    expect(sampleHidden({}, { sample: true })).toBe(false);
    expect(sampleHidden({ HIDE_SAMPLE_RELEASES: '1' }, { sample: false })).toBe(false);
  });
  it('publishedDownloadHosts drops the sample host only when hidden', () => {
    const hosts = [
      { name: 'GitHub', hostnames: ['github.com'] },
      { name: 'Sample', hostnames: ['downloads.example.invalid'] },
    ];
    expect(publishedDownloadHosts(hosts, true).map((h) => h.name)).toEqual(['GitHub']);
    expect(publishedDownloadHosts(hosts, false).map((h) => h.name)).toEqual(['GitHub', 'Sample']);
  });
});

describe('loadReleases: field rules (§6.2)', () => {
  const cases: Array<[string, Record<string, unknown>, RegExp]> = [
    ['version not x.y.z', { version: '1.0' }, /releases\[0\].* version: must look like 1\.2\.3/],
    ['version with a suffix', { version: '1.0.0-beta' }, /version/],
    ['build 0', { build: 0 }, /build: must be an integer ≥ 1/],
    ['build not an integer', { build: 8.5 }, /build/],
    ['build as a string', { build: '8' }, /build/],
    ['unknown channel', { channel: 'nightly' }, /channel/],
    ['betaNumber 0', { betaNumber: 0, tag: 'v1.0.0-beta.0' }, /betaNumber/],
    ['beta without betaNumber', { betaNumber: undefined }, /betaNumber: is required for a beta/],
    ['beta tag mismatch', { tag: 'v1.0.0-beta.2' }, /tag: must be "v1\.0\.0-beta\.1"/],
    ['beta tag in another style', { tag: '1.0.0b1' }, /tag/],
    ['date without an offset', { date: '2026-11-03T17:00:00' }, /date: must be an ISO 8601/],
    ['date only', { date: '2026-11-03' }, /date/],
    ['minimumSystemVersion with letters', { minimumSystemVersion: 'macOS 27' }, /minimumSystemVersion/],
    ['minimumSystemVersion with four parts', { minimumSystemVersion: '27.0.0.1' }, /minimumSystemVersion/],
    ['dmg.url over http', { dmg: { url: 'http://downloads.example.invalid/a.dmg', length: 1 } }, /dmg\.url: must be an absolute https: URL/],
    ['dmg.url relative', { dmg: { url: '/a.dmg', length: 1 } }, /dmg\.url/],
    ['dmg.length 0', { dmg: { url: 'https://downloads.example.invalid/a.dmg', length: 0 } }, /dmg\.length/],
    ['dmg missing length', { dmg: { url: 'https://downloads.example.invalid/a.dmg' } }, /dmg\.length/],
    ['zip.url over http', { zip: { url: 'http://downloads.example.invalid/a.zip', length: 1, edSignature: SIG } }, /zip\.url/],
    ['zip.length negative', { zip: { url: 'https://downloads.example.invalid/a.zip', length: -1, edSignature: SIG } }, /zip\.length/],
    ['zip.edSignature too short', { zip: { url: 'https://downloads.example.invalid/a.zip', length: 1, edSignature: 'abc==' } }, /zip\.edSignature/],
    ['zip.edSignature missing padding', { zip: { url: 'https://downloads.example.invalid/a.zip', length: 1, edSignature: SIG.slice(0, 86) + 'AA' } }, /zip\.edSignature/],
    ['notes empty', { notes: '' }, /notes: must not be empty/],
    ['notes whitespace', { notes: '  \n' }, /notes/],
    ['notesUrl over http', { notesUrl: 'http://example.com/notes' }, /notesUrl/],
    ['a required field missing', { minimumSystemVersion: undefined }, /minimumSystemVersion/],
  ];
  for (const [name, overrides, expected] of cases) {
    it(`rejects ${name}`, () => {
      const bad = entry(overrides);
      for (const [key, value] of Object.entries(overrides)) if (value === undefined) delete bad[key];
      expect(problems([bad]).join('\n')).toMatch(expected);
    });
  }

  it('rejects a stable with a betaNumber', () => {
    expect(problems([stable({ betaNumber: 1 })]).join('\n')).toMatch(/betaNumber: must be absent for a stable/);
  });

  it('rejects a stable tag that isn’t v{version}', () => {
    expect(problems([stable({ tag: 'v1.0.0-beta.1' })]).join('\n')).toMatch(/tag: must be "v1\.0\.0"/);
  });

  it('names the entry by index and tag', () => {
    expect(problems([entry(), entry({ build: 9, betaNumber: 2, notes: '' })])).toEqual([
      'releases[1] (v1.0.0-beta.2) notes: must not be empty',
    ]);
  });
});

describe('loadReleases: unknown fields (strict objects)', () => {
  it('rejects an unknown field on an entry', () => {
    expect(problems([entry({ sha: 'abc' })]).join('\n')).toMatch(/releases\[0\].*sha/);
  });
  it('rejects a typo’d field', () => {
    const bad = entry({ minimumSystemVerison: '27.0' });
    delete bad.minimumSystemVersion;
    expect(problems([bad]).join('\n')).toMatch(/minimumSystemVerison/);
  });
  it('rejects an unknown field in dmg and zip', () => {
    expect(
      problems([entry({ dmg: { url: 'https://downloads.example.invalid/a.dmg', length: 1, sha256: 'x' } })]).join('\n'),
    ).toMatch(/dmg/);
    expect(
      problems([
        entry({ zip: { url: 'https://downloads.example.invalid/a.zip', length: 1, edSignature: SIG, extra: 1 } }),
      ]).join('\n'),
    ).toMatch(/zip/);
  });
  it('rejects an unknown top-level field and a non-boolean sample', () => {
    expect(problems([entry()], { latest: 'v1.0.0' }).join('\n')).toMatch(/latest/);
    expect(problems([entry()], { sample: 'yes' }).join('\n')).toMatch(/sample/);
  });
  it('rejects a file without a releases array', () => {
    expect(() => loadReleases({ sample: true }, { downloadHosts: HOSTS })).toThrow(/releases/);
  });
});

describe('loadReleases: DOWNLOAD_HOSTS', () => {
  it('rejects a dmg or zip whose hostname isn’t listed', () => {
    const lines = problems([
      entry({
        dmg: { url: 'https://cdn.example.com/a.dmg', length: 1 },
        zip: { url: 'https://other.example.com/a.zip', length: 1, edSignature: SIG },
      }),
    ]);
    expect(lines).toEqual([
      "releases[0] (v1.0.0-beta.1) dmg.url: host cdn.example.com isn't in DOWNLOAD_HOSTS (src/config.ts)",
      "releases[0] (v1.0.0-beta.1) zip.url: host other.example.com isn't in DOWNLOAD_HOSTS (src/config.ts)",
    ]);
  });
  it('matches hostnames exactly, not by suffix', () => {
    expect(
      problems([entry({ dmg: { url: 'https://evil.downloads.example.invalid/a.dmg', length: 1 } })]).join('\n'),
    ).toMatch(/evil\.downloads\.example\.invalid/);
  });
  it('accepts any listed host, with any path (URLs are opaque)', () => {
    const hosts = [{ hostnames: ['a.example.com'] }, { hostnames: ['b.example.com', 'c.example.com'] }];
    const releases = loadReleases(
      {
        releases: [
          entry({
            dmg: { url: 'https://b.example.com/x?y=1', length: 1 },
            zip: { url: 'https://c.example.com/whatever.zip', length: 1, edSignature: SIG },
          }),
        ],
      },
      { downloadHosts: hosts },
    );
    expect(releases[0]!.dmg.url).toBe('https://b.example.com/x?y=1');
  });
  it('rejects every host when DOWNLOAD_HOSTS is empty', () => {
    expect(() => loadReleases({ releases: [entry()] }, { downloadHosts: [] })).toThrow(/DOWNLOAD_HOSTS/);
  });
});

describe('loadReleases: cross-entry rules (§6.2)', () => {
  it('rejects a duplicate build', () => {
    expect(problems([entry({ build: 8 }), entry({ build: 8, betaNumber: 2 })]).join('\n')).toMatch(
      /releases\[1\] \(v1\.0\.0-beta\.2\) build: 8 is already used by releases\[0\]/,
    );
  });
  it('rejects a duplicate tag (and so a duplicate betaNumber in one version)', () => {
    const lines = problems([entry({ build: 8 }), entry({ build: 9 })]).join('\n');
    expect(lines).toMatch(/tag: v1\.0\.0-beta\.1 is already used by releases\[0\]/);
    expect(lines).toMatch(/betaNumber: 1\.0\.0 beta 1 is already releases\[0\]/);
  });
  it('rejects a higher betaNumber with a lower build', () => {
    expect(problems([entry({ build: 9, betaNumber: 1 }), entry({ build: 8, betaNumber: 2 })]).join('\n')).toMatch(
      /releases\[1\] \(v1\.0\.0-beta\.2\) build: 1\.0\.0 beta 2 must have a higher build than beta 1 \(build 9\)/,
    );
  });
  it('allows beta numbering to restart for a new version', () => {
    expect(load([entry({ build: 8 }), stable({ build: 9 }), entry({ version: '1.1.0', build: 10 })])).toHaveLength(3);
  });
  it('rejects a stable whose build isn’t above every beta of its version', () => {
    expect(problems([entry({ build: 9 }), stable({ build: 8 })]).join('\n')).toMatch(
      /releases\[1\] \(v1\.0\.0\) build: the stable 1\.0\.0 must have a higher build than 1\.0\.0 beta 1 \(build 9\)/,
    );
  });
  it('rejects two stables of one version', () => {
    const lines = problems([stable({ build: 9 }), stable({ build: 10 })]).join('\n');
    expect(lines).toMatch(/channel: version 1\.0\.0 already has a stable release/);
  });
});

describe('deriveReleaseState (§7.1)', () => {
  const r = (build: number, channel: 'beta' | 'stable', extra: Partial<Release> = {}): Release =>
    ({
      version: '1.0.0',
      build,
      channel,
      betaNumber: channel === 'beta' ? build : undefined,
      tag: `t${build}`,
      date: '2026-11-01T00:00:00Z',
      ...extra,
    }) as Release;

  it('no releases → comingSoon', () => {
    expect(deriveReleaseState([])).toEqual({ state: 'comingSoon', latestStable: null, latestBeta: null });
  });

  it('betas only → beta, with the highest-build beta', () => {
    const state = deriveReleaseState([r(8, 'beta'), r(10, 'beta'), r(9, 'beta')]);
    expect(state.state).toBe('beta');
    expect(state.latestStable).toBeNull();
    expect(state.latestBeta?.build).toBe(10);
  });

  it('a stable present → released, with the highest-build stable', () => {
    const state = deriveReleaseState([r(8, 'beta'), r(10, 'stable'), r(12, 'stable'), r(9, 'beta')]);
    expect(state.state).toBe('released');
    expect(state.latestStable?.build).toBe(12);
    expect(state.latestBeta).toBeNull();
  });

  it('latestBeta only when its build is higher than latestStable’s', () => {
    expect(deriveReleaseState([r(10, 'stable'), r(11, 'beta')]).latestBeta?.build).toBe(11);
    expect(deriveReleaseState([r(10, 'stable'), r(9, 'beta')]).latestBeta).toBeNull();
  });

  it('“newest” means highest build, not latest date or highest version', () => {
    const state = deriveReleaseState([
      r(8, 'beta', { date: '2027-01-01T00:00:00Z', version: '9.9.9' }),
      r(9, 'beta', { date: '2026-01-01T00:00:00Z', version: '1.0.0' }),
    ]);
    expect(state.latestBeta?.build).toBe(9);
    const released2 = deriveReleaseState([
      r(20, 'stable', { date: '2026-01-01T00:00:00Z', version: '1.0.0' }),
      r(15, 'stable', { date: '2027-01-01T00:00:00Z', version: '2.0.0' }),
    ]);
    expect(released2.latestStable?.build).toBe(20);
  });

  it('matches the fixtures', () => {
    const fromReleased = deriveReleaseState(load(released.releases));
    expect(fromReleased.state).toBe('released');
    expect(fromReleased.latestStable?.tag).toBe('v1.0.0');
    expect(fromReleased.latestBeta?.tag).toBe('v1.1.0-beta.1');
    expect(deriveReleaseState(load(comingSoon.releases)).state).toBe('comingSoon');
    expect(deriveReleaseState(loadReleases(sample, { downloadHosts: HOSTS })).latestBeta?.tag).toBe('v1.0.0-beta.2');
  });
});

describe('upsertRelease (R21.4)', () => {
  it('replaces only the entry with the same build and keeps the order newest first', () => {
    const releases = load(released.releases);
    const republished = { ...releases[2]!, date: '2026-11-07T09:00:00Z', notes: '- **Fixed:** Re-signed.' };
    const next = upsertRelease(releases, republished);
    expect(next.map((x) => x.build)).toEqual([12, 10, 9, 8]);
    expect(next[2]!.notes).toBe('- **Fixed:** Re-signed.');
    expect(next.filter((_, i) => i !== 2)).toEqual(releases.filter((_, i) => i !== 2));
  });
  it('inserts a new build in order', () => {
    const releases = load(released.releases);
    const added = { ...releases[0]!, build: 11 };
    expect(upsertRelease(releases, added).map((x) => x.build)).toEqual([12, 11, 10, 9, 8]);
  });
});

describe('labels', () => {
  it('formats “{v} beta {n}”, titles and notes paths', () => {
    const [nextBeta, stableRelease] = load(released.releases);
    expect(releaseVersionLabel(nextBeta!)).toBe('1.1.0 beta 1');
    expect(releaseTitle(nextBeta!)).toBe('Stewed 1.1.0 beta 1');
    expect(releaseVersionLabel(stableRelease!)).toBe('1.0.0');
    expect(releaseTitle(stableRelease!)).toBe('Stewed 1.0.0');
    expect(releaseNotesPath(nextBeta!)).toBe('/releases/v1.1.0-beta.1/');
  });
});

describe('src/lib', () => {
  it('has no GitHub URL patterns (download URLs are opaque, R6.4)', () => {
    const dir = new URL('./', import.meta.url);
    for (const name of readdirSync(dir)) {
      if (!/\.(ts|js|astro)$/.test(name) || /\.test\./.test(name)) continue;
      const source = readFileSync(new URL(name, dir), 'utf8');
      expect(source, name).not.toMatch(/github(usercontent)?\.com|releases\/download|\/releases\/tag\//i);
    }
  });
});
