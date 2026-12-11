// Release data (WEBSITE.md §6–7): the zod schema for src/data/releases.json, its
// cross-entry rules, the DOWNLOAD_HOSTS hostname check, loading (sorted by build,
// newest first) and the derived release state (comingSoon / beta / released).
//
// Everything here is pure except getReleases()/getReleaseState(), which read the
// committed src/data/releases.json once. They throw on invalid data, so
// `astro build` fails with a message that names the entry and the field (R6.3).
//
// Download URLs are opaque absolute https URLs (R6.4). Nothing here builds a URL
// from a tag or version, parses one, or assumes where binaries are hosted.
import { z } from 'zod';
import { APP_NAME, DOWNLOAD_HOSTS } from '../config';
import releasesData from '../data/releases.json';

/** An absolute `https:` URL. */
function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

const HttpsUrl = z.string().refine(isHttpsUrl, { message: 'must be an absolute https: URL' });

const Bytes = z.int().positive({ message: 'must be a whole number of bytes greater than 0' });

/** One entry in src/data/releases.json (WEBSITE.md §6.2). Unknown fields are errors. */
export const ReleaseEntry = z
  .strictObject({
    version: z.string().regex(/^\d+\.\d+\.\d+$/, { message: 'must look like 1.2.3' }),
    build: z.int().min(1, { message: 'must be an integer ≥ 1' }),
    channel: z.enum(['beta', 'stable']),
    betaNumber: z.int().min(1, { message: 'must be an integer ≥ 1' }).optional(),
    tag: z.string(),
    date: z.iso.datetime({ offset: true, message: 'must be an ISO 8601 date-time with an offset, e.g. 2026-11-03T15:04:05Z' }),
    minimumSystemVersion: z.string().regex(/^\d+(\.\d+){0,2}$/, { message: 'must look like 27.0' }),
    dmg: z.strictObject({ url: HttpsUrl, length: Bytes }),
    zip: z.strictObject({
      url: HttpsUrl,
      length: Bytes,
      edSignature: z
        .string()
        .regex(/^[A-Za-z0-9+/]{86}==$/, { message: 'must be a base64 Ed25519 signature (86 characters then ==)' }),
    }),
    notes: z.string().refine((notes) => notes.trim().length > 0, { message: 'must not be empty' }),
    notesUrl: HttpsUrl.optional(),
  })
  .superRefine((entry, ctx) => {
    if (entry.channel === 'beta' && entry.betaNumber === undefined) {
      ctx.addIssue({ code: 'custom', path: ['betaNumber'], message: 'is required for a beta' });
    }
    if (entry.channel === 'stable' && entry.betaNumber !== undefined) {
      ctx.addIssue({ code: 'custom', path: ['betaNumber'], message: 'must be absent for a stable release' });
    }
    const expected = expectedTag(entry);
    if (expected !== null && entry.tag !== expected) {
      ctx.addIssue({ code: 'custom', path: ['tag'], message: `must be "${expected}"` });
    }
  });

/** One release (WEBSITE.md §6.2). */
export type Release = z.infer<typeof ReleaseEntry>;

/** `v{version}-beta.{betaNumber}` for betas, `v{version}` for stable; null if betaNumber is missing. */
function expectedTag(entry: Pick<Release, 'version' | 'channel' | 'betaNumber'>): string | null {
  if (entry.channel === 'stable') return `v${entry.version}`;
  return entry.betaNumber === undefined ? null : `v${entry.version}-beta.${entry.betaNumber}`;
}

/** The cross-entry rules of WEBSITE.md §6.2. */
function checkCrossEntryRules(releases: readonly Release[], ctx: z.RefinementCtx): void {
  const issue = (index: number, field: string, message: string) =>
    ctx.addIssue({ code: 'custom', path: ['releases', index, field], message });

  const firstByBuild = new Map<number, number>();
  const firstByTag = new Map<string, number>();
  releases.forEach((release, index) => {
    const build = firstByBuild.get(release.build);
    if (build !== undefined) issue(index, 'build', `${release.build} is already used by releases[${build}]`);
    else firstByBuild.set(release.build, index);
    const tag = firstByTag.get(release.tag);
    if (tag !== undefined) issue(index, 'tag', `${release.tag} is already used by releases[${tag}]`);
    else firstByTag.set(release.tag, index);
  });

  const byVersion = new Map<string, number[]>();
  releases.forEach((release, index) => {
    byVersion.set(release.version, [...(byVersion.get(release.version) ?? []), index]);
  });
  for (const [version, indexes] of byVersion) {
    const betas = indexes.filter((i) => releases[i]!.channel === 'beta');
    const stables = indexes.filter((i) => releases[i]!.channel === 'stable');

    for (const extra of stables.slice(1)) {
      issue(extra, 'channel', `version ${version} already has a stable release (releases[${stables[0]}])`);
    }

    const seenBeta = new Map<number, number>();
    for (const i of betas) {
      const n = releases[i]!.betaNumber!;
      const other = seenBeta.get(n);
      if (other !== undefined) issue(i, 'betaNumber', `${version} beta ${n} is already releases[${other}]`);
      else seenBeta.set(n, i);
    }
    for (const a of betas) {
      for (const b of betas) {
        const ra = releases[a]!;
        const rb = releases[b]!;
        if (ra.betaNumber! > rb.betaNumber! && ra.build <= rb.build) {
          issue(
            a,
            'build',
            `${version} beta ${ra.betaNumber} must have a higher build than beta ${rb.betaNumber} (build ${rb.build})`,
          );
        }
      }
    }
    for (const s of stables) {
      for (const b of betas) {
        if (releases[s]!.build <= releases[b]!.build) {
          issue(
            s,
            'build',
            `the stable ${version} must have a higher build than ${version} beta ${releases[b]!.betaNumber} (build ${releases[b]!.build})`,
          );
        }
      }
    }
  }
}

/** The whole src/data/releases.json file (WEBSITE.md §6.2), including the cross-entry rules. */
export const ReleasesFile = z
  .strictObject({
    $schema: z.string().optional(),
    sample: z.boolean().optional(),
    releases: z.array(ReleaseEntry),
  })
  .superRefine((file, ctx) => checkCrossEntryRules(file.releases, ctx));

export type ReleasesFileData = z.infer<typeof ReleasesFile>;

/** The part of DOWNLOAD_HOSTS (src/config.ts) the hostname rule needs. */
export type DownloadHosts = ReadonlyArray<{ readonly hostnames: readonly string[] }>;

export interface LoadOptions {
  /** Allowed download hosts. Defaults to DOWNLOAD_HOSTS from src/config.ts. */
  downloadHosts?: DownloadHosts;
  /** Where the data came from, for error messages. */
  source?: string;
  /**
   * Drop sample data (`"sample": true`) after validating it, so the site builds in the
   * comingSoon state. Set for the deploy build on main (HIDE_SAMPLE_RELEASES=1, R4.2).
   */
  hideSample?: boolean;
}

/** Thrown by loadReleases(); `issues` holds one readable line per problem. */
export class ReleasesError extends Error {
  readonly issues: string[];
  constructor(source: string, issues: string[]) {
    super(`${source} is invalid:\n${issues.map((line) => `  - ${line}`).join('\n')}`);
    this.name = 'ReleasesError';
    this.issues = issues;
  }
}

/** “releases[0] (v1.0.0-beta.2) zip.url” for an issue path. */
function describePath(path: ReadonlyArray<PropertyKey>, input: unknown): string {
  if (path[0] === 'releases' && typeof path[1] === 'number') {
    const entries = (input as { releases?: unknown })?.releases;
    const entry = Array.isArray(entries) ? entries[path[1]] : undefined;
    const tag = entry && typeof entry === 'object' ? (entry as { tag?: unknown }).tag : undefined;
    const label = `releases[${path[1]}]${typeof tag === 'string' ? ` (${tag})` : ''}`;
    const field = path.slice(2).map(String).join('.');
    return field ? `${label} ${field}` : label;
  }
  return path.length > 0 ? path.map(String).join('.') : '(file)';
}

function hostnameProblems(releases: readonly Release[], hosts: DownloadHosts): string[] {
  const allowed = new Set(hosts.flatMap((host) => host.hostnames.map((name) => name.toLowerCase())));
  const problems: string[] = [];
  releases.forEach((release, index) => {
    const urls: Array<[string, string]> = [
      ['dmg.url', release.dmg.url],
      ['zip.url', release.zip.url],
    ];
    for (const [field, url] of urls) {
      const hostname = new URL(url).hostname.toLowerCase();
      if (!allowed.has(hostname)) {
        problems.push(
          `releases[${index}] (${release.tag}) ${field}: host ${hostname} isn't in DOWNLOAD_HOSTS (src/config.ts)`,
        );
      }
    }
  });
  return problems;
}

/**
 * Validate parsed releases.json data and return its releases sorted by build,
 * newest first. Throws ReleasesError naming each entry and field on invalid data.
 */
export function loadReleases(json: unknown, options: LoadOptions = {}): Release[] {
  const source = options.source ?? 'src/data/releases.json';
  const result = ReleasesFile.safeParse(json);
  if (!result.success) {
    throw new ReleasesError(
      source,
      result.error.issues.map((issue) => `${describePath(issue.path, json)}: ${issue.message}`),
    );
  }
  const hostProblems = hostnameProblems(result.data.releases, options.downloadHosts ?? DOWNLOAD_HOSTS);
  if (hostProblems.length > 0) throw new ReleasesError(source, hostProblems);
  if (options.hideSample && result.data.sample === true) return [];
  return [...result.data.releases].sort((a, b) => b.build - a.build);
}

/** The derived release state (WEBSITE.md §7.1). */
export type ReleaseState =
  | { state: 'comingSoon'; latestStable: null; latestBeta: null }
  | { state: 'beta'; latestStable: null; latestBeta: Release }
  | { state: 'released'; latestStable: Release; latestBeta: Release | null };

function highestBuild(releases: readonly Release[]): Release | null {
  return releases.reduce<Release | null>((best, r) => (best === null || r.build > best.build ? r : best), null);
}

/**
 * The release state for a set of releases (any order). “Newest” always means the
 * highest build, never the latest date or the highest version string.
 */
export function deriveReleaseState(releases: readonly Release[]): ReleaseState {
  const latestStable = highestBuild(releases.filter((r) => r.channel === 'stable'));
  const newestBeta = highestBuild(releases.filter((r) => r.channel === 'beta'));
  if (latestStable !== null) {
    const latestBeta = newestBeta !== null && newestBeta.build > latestStable.build ? newestBeta : null;
    return { state: 'released', latestStable, latestBeta };
  }
  if (newestBeta !== null) return { state: 'beta', latestStable: null, latestBeta: newestBeta };
  return { state: 'comingSoon', latestStable: null, latestBeta: null };
}

/**
 * Insert or replace one entry by build, as Stewed’s release job does (WEBSITE.md
 * §21.2, R21.4): other entries are never removed or changed; the result is sorted by
 * build, newest first.
 */
export function upsertRelease(releases: readonly Release[], entry: Release): Release[] {
  return [...releases.filter((r) => r.build !== entry.build), entry].sort((a, b) => b.build - a.build);
}

/** “1.0.0 beta 2” or “1.0.0” (WEBSITE.md §7.3). Tags appear only in monospace labels. */
export function releaseVersionLabel(release: Pick<Release, 'version' | 'channel' | 'betaNumber'>): string {
  return release.channel === 'beta' ? `${release.version} beta ${release.betaNumber}` : release.version;
}

/** “Stewed 1.0.0 beta 2” or “Stewed 1.0.0”. */
export function releaseTitle(release: Pick<Release, 'version' | 'channel' | 'betaNumber'>): string {
  return `${APP_NAME} ${releaseVersionLabel(release)}`;
}

/** The release-notes page path, `/releases/{tag}/` (WEBSITE.md §14.2), with a trailing slash. */
export function releaseNotesPath(release: Pick<Release, 'tag'>): string {
  return `/releases/${release.tag}/`;
}

/** The placeholder download host the sample data uses (§6.5). Never deployed. */
export const SAMPLE_HOST = 'downloads.example.invalid';

/**
 * Whether this build hides the sample data: HIDE_SAMPLE_RELEASES=1 (set for the
 * deploy build on main, R4.2) and src/data/releases.json is `"sample": true`.
 * The deployed site is then in the comingSoon state until the first real release.
 */
export function sampleHidden(
  env: Record<string, string | undefined> = (globalThis as { process?: { env: Record<string, string | undefined> } })
    .process?.env ?? {},
  data: { sample?: boolean } = releasesData,
): boolean {
  return env.HIDE_SAMPLE_RELEASES === '1' && data.sample === true;
}

/**
 * DOWNLOAD_HOSTS as the privacy page names them: without the sample host when the
 * sample data is hidden, so the deployed site never mentions it.
 */
export function publishedDownloadHosts<H extends { readonly hostnames: readonly string[] }>(
  hosts: readonly H[],
  hidden: boolean = sampleHidden(),
): H[] {
  return hidden ? hosts.filter((host) => !host.hostnames.every((name) => name === SAMPLE_HOST)) : [...hosts];
}

let cached: Release[] | null = null;

/**
 * Every release in src/data/releases.json, validated, newest build first. Throws on
 * invalid data. Empty when the sample data is hidden (sampleHidden()).
 */
export function getReleases(): Release[] {
  cached ??= loadReleases(releasesData, { hideSample: sampleHidden() });
  return cached;
}

/** The site’s release state, derived from src/data/releases.json. */
export function getReleaseState(): ReleaseState {
  return deriveReleaseState(getReleases());
}
