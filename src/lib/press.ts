// Press-kit fact-sheet values derived from the release state (WEBSITE.md §15).
// Pure; tested in press.test.ts.
import type { Release, ReleaseState } from './releases';
import { formatLongDate } from './help';

/** “Stewed 1.0.0”, or “1.0.0 beta 2” for a beta. */
export function versionLabel(release: Release): string {
  return release.channel === 'beta' && release.betaNumber !== undefined
    ? `${release.version} beta ${release.betaNumber}`
    : release.version;
}

/**
 * Fact-sheet “Release date”: “To be announced” before any release, “In public beta”
 * before the first stable, then the date of the first stable release (lowest build).
 *
 * @param releases every release in releases.json (any order). Falls back to
 *   `state.latestStable` when no stable is in the list.
 */
export function releaseDateLabel(state: ReleaseState, releases: readonly Release[]): string {
  switch (state.state) {
    case 'comingSoon':
      return 'To be announced';
    case 'beta':
      return 'In public beta';
    case 'released': {
      const first = releases
        .filter((r) => r.channel === 'stable')
        .reduce<Release>((a, b) => (b.build < a.build ? b : a), state.latestStable);
      return formatLongDate(new Date(first.date));
    }
  }
}

/** Fact-sheet “Latest version”: the latest stable once one exists, else the latest beta. */
export function latestVersionLabel(state: ReleaseState): string {
  switch (state.state) {
    case 'comingSoon':
      return 'Not released yet';
    case 'beta':
      return versionLabel(state.latestBeta);
    case 'released':
      return versionLabel(state.latestStable);
  }
}
