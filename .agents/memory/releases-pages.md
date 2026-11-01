# Releases pages: where things live

Recorded 2026-11-01 (issue #5).

- `/releases` and `/releases/{tag}/` read only `getReleases()` / `deriveReleaseState()`; the tag pages’ path is what `releaseNotesPath()` (and so the appcast) links to. `scripts/check-links.js` checks every appcast `releaseNotesLink`; nothing about them may be allow-listed.
- Notes Markdown renders through `src/lib/release-notes.ts` (`marked`, raw HTML escaped, unsafe link schemes dropped, images as alt text, headings demoted, `**New:**`/`**Improved:**`/`**Fixed:**` labels). Change the rules there and in its tests, never in the page.
- `src/lib/releases.test.ts` fails if any file in `src/lib` contains a GitHub URL pattern (`github.com`, `releases/download`, `/releases/tag/`). The REPO_PUBLIC-only “On GitHub” URL is therefore built in `src/components/ReleaseArticle.astro`, not in `src/lib`.
- The All / Stable / Beta filter (`ReleaseFilter.astro`) is hidden without JS, so everything shows; a `#tag` deep link resets a `?channel=` that would hide its target.
- Fixture states for screenshots: copy `src/lib/__fixtures__/releases-{released,coming-soon}.json` over `src/data/releases.json`, build, then restore it. Never commit the swap.
