# Previewing the three release states

Recorded 2026-11-01 (issue #2).

- `src/lib/__fixtures__/releases-released.json` (stable 1.0.0 plus a newer 1.1.0 beta) and `releases-coming-soon.json` (no releases) drive the `released` and `comingSoon` states in tests. The committed `src/data/releases.json` is the beta-only sample.
- There is deliberately no env switch for the release data. To screenshot another state, copy a fixture over `src/data/releases.json`, run `npx astro build`, take the screenshots, then restore the file (`git checkout src/data/releases.json`). Never commit the swap.
- `getReleases()`/`getReleaseState()` validate the file once per build and throw `ReleasesError` naming the entry and field, so invalid data fails every page and `/appcast.xml`.
- `scripts/check-links.allow` entries may end in `*` (prefix match). `/releases/v*` is listed until #5 adds the `/releases/{tag}/` pages that `/appcast.xml` links to.
