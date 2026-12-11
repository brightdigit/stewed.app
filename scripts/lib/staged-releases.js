// Which staged GitHub Releases to publish before a deploy (WEBSITE.md §21).
//
// Stewed's release CI stages every build: it uploads the DMG and zip to a
// draft Release on this repo and opens a PR that adds the build's entry to
// src/data/releases.json. Merging that PR is what publishes the build. Before
// the site deploys, every entry's Release must be published, or the appcast
// and download buttons would point at a draft's assets, which nobody else can
// download.
//
// Pure, so it's unit-tested; scripts/publish-staged-releases.js does the I/O.

/**
 * @param {string | null} releasesJson The text of src/data/releases.json, or null if it doesn't exist.
 * @param {Array<{ id: number, tag_name: string, draft: boolean }>} githubReleases This repo's Releases, drafts included.
 * @returns {{ publish: Array<{ id: number, tag: string }>, problems: string[] }}
 */
export function stagedReleasesToPublish(releasesJson, githubReleases) {
  if (releasesJson === null) return { publish: [], problems: [] };

  let data;
  try {
    data = JSON.parse(releasesJson);
  } catch (error) {
    return { publish: [], problems: [`src/data/releases.json isn't valid JSON: ${error.message}`] };
  }
  // Sample data has no Releases behind it, and the deploy guard refuses it anyway (R4.2).
  if (data?.sample === true) return { publish: [], problems: [] };

  const byTag = new Map();
  for (const release of githubReleases) {
    const list = byTag.get(release.tag_name) ?? [];
    list.push(release);
    byTag.set(release.tag_name, list);
  }

  const publish = [];
  const problems = [];
  for (const entry of data?.releases ?? []) {
    const matches = byTag.get(entry.tag) ?? [];
    if (matches.length === 0) {
      problems.push(`${entry.tag} (build ${entry.build}) has no GitHub Release on this repo, so its download URLs would 404.`);
      continue;
    }
    if (matches.length > 1) {
      problems.push(`${entry.tag} (build ${entry.build}) has ${matches.length} GitHub Releases; expected one.`);
      continue;
    }
    if (matches[0].draft) publish.push({ id: matches[0].id, tag: entry.tag });
  }
  return { publish, problems };
}
