// PLACEHOLDER (issue #1). Issue #2 replaces this file with the real schema,
// validation (`loadReleases`) and derivation (`deriveReleaseState`) from
// WEBSITE.md §6–7, reading src/data/releases.json.
//
// Until then getReleaseState() returns a hard-coded, clearly fake beta-like state so
// the Nav pill renders. Keep the exported types and getReleaseState() signature when
// replacing it: Nav (and later DownloadCta, LaunchBanner…) depend on them.

/** One entry in src/data/releases.json (WEBSITE.md §6.2). */
export interface Release {
  version: string;
  build: number;
  channel: 'beta' | 'stable';
  betaNumber?: number;
  tag: string;
  date: string;
  minimumSystemVersion: string;
  dmg: { url: string; length: number };
  zip: { url: string; length: number; edSignature: string };
  notes: string;
  notesUrl?: string;
}

/** The derived release state (WEBSITE.md §7.1). */
export type ReleaseState =
  | { state: 'comingSoon'; latestStable: null; latestBeta: null }
  | { state: 'beta'; latestStable: null; latestBeta: Release }
  | { state: 'released'; latestStable: Release; latestBeta: Release | null };

const PLACEHOLDER_BETA: Release = {
  version: '1.0.0',
  build: 9,
  channel: 'beta',
  betaNumber: 2,
  tag: 'v1.0.0-beta.2',
  date: '2026-11-06T17:00:00Z',
  minimumSystemVersion: '27.0',
  dmg: {
    url: 'https://downloads.example.invalid/stewed/v1.0.0-beta.2/Stewed-1.0.0-beta.2.dmg',
    length: 18900000,
  },
  zip: {
    url: 'https://downloads.example.invalid/stewed/v1.0.0-beta.2/Stewed-1.0.0-beta.2.zip',
    length: 17800000,
    edSignature:
      'U0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUA==',
  },
  notes: '- **Fixed:** Placeholder. Replaced by src/data/releases.json in issue #2.',
};

/** The site's release state. Placeholder: always `beta`. */
export function getReleaseState(): ReleaseState {
  return { state: 'beta', latestStable: null, latestBeta: PLACEHOLDER_BETA };
}
