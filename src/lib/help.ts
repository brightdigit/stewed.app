import type { GlyphName } from './glyphs';
// Help topics, in the order the help index and the HelpLayout sidebar show them
// (WEBSITE.md §9.4). The help collection's `topic` field uses these ids.

export const HELP_TOPIC_IDS = ['getting-started', 'runtimes', 'simulators', 'troubleshooting', 'reference'] as const;

export type HelpTopicId = (typeof HELP_TOPIC_IDS)[number];

export const HELP_TOPICS: ReadonlyArray<{ id: HelpTopicId; label: string }> = [
  { id: 'getting-started', label: 'Getting started' },
  { id: 'runtimes', label: 'Runtimes' },
  { id: 'simulators', label: 'Simulators' },
  { id: 'troubleshooting', label: 'Troubleshooting' },
  { id: 'reference', label: 'Reference' },
];

/**
 * Extra sidebar/index entries that point at a section rather than an article
 * (§5.6.7: “Runtimes you can’t delete” → /help/runtime-status#cant-delete).
 */
export const HELP_EXTRA_LINKS: ReadonlyArray<{ topic: HelpTopicId; title: string; href: string; description: string }> = [
  {
    topic: 'runtimes',
    title: 'Runtimes you can’t delete',
    href: '/help/runtime-status#cant-delete',
    description: 'Runtimes bundled with Xcode and legacy runtimes are listed, but Stewed never deletes them.',
  },
];

export function helpTopicLabel(id: HelpTopicId): string {
  return HELP_TOPICS.find((topic) => topic.id === id)?.label ?? id;
}

/** Long date as shown on help and legal pages, e.g. “November 1, 2026” (UTC). */
export function formatLongDate(date: Date): string {
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

/**
 * Site pages (not help articles) that an article's `related` list may name by
 * path, with the title the Related box shows.
 */
export const HELP_RELATED_SITE_PAGES: Readonly<Record<string, string>> = {
  '/support': 'Support',
  '/privacy': 'Privacy Policy',
  '/releases': 'Release notes',
};

export interface RelatedLink {
  title: string;
  href: string;
}

/**
 * Resolves an article's `related` entries (WEBSITE.md §9.3) into links. Each entry
 * is a help slug (`runtime-status`) or a site path from HELP_RELATED_SITE_PAGES
 * (`/support`). Throws on anything else, so a typo or a deleted article fails
 * the build instead of shipping a broken link.
 */
export function resolveRelated(
  from: string,
  related: ReadonlyArray<string>,
  articles: ReadonlyArray<{ id: string; title: string }>,
): RelatedLink[] {
  return related.map((entry) => {
    if (entry.startsWith('/')) {
      const title = HELP_RELATED_SITE_PAGES[entry];
      if (!title) throw new Error(`Help article “${from}”: related page “${entry}” isn’t in HELP_RELATED_SITE_PAGES.`);
      return { title, href: entry };
    }
    if (entry === from) throw new Error(`Help article “${from}” lists itself as related.`);
    const article = articles.find((candidate) => candidate.id === entry);
    if (!article) throw new Error(`Help article “${from}”: related article “${entry}” doesn’t exist.`);
    return { title: article.title, href: `/help/${article.id}` };
  });
}

export interface TocHeading {
  depth: number;
  slug: string;
  text: string;
}

const JSX_H2 = /^<h2\s+id="([^"]+)"[^>]*>(.*?)<\/h2>\s*$/;

/**
 * The article's `h2`s in document order, for the “On this page” TOC.
 *
 * Astro collects Markdown headings (`## Title`) but not JSX ones such as
 * `<h2 id="cant-delete">…</h2>`, which an article uses when the app hard-codes an
 * anchor that differs from the generated slug. This walks the MDX source and
 * slots those JSX headings in between the collected ones.
 */
export function helpToc(source: string, collected: ReadonlyArray<TocHeading>): TocHeading[] {
  const markdown = collected.filter((heading) => heading.depth === 2);
  const toc: TocHeading[] = [];
  let next = 0;
  let fence: string | null = null;
  for (const line of source.split('\n')) {
    const trimmed = line.trim();
    const fenceMatch = /^(```|~~~)/.exec(trimmed);
    if (fenceMatch) {
      fence = fence === null ? fenceMatch[1] : fence === fenceMatch[1] ? null : fence;
      continue;
    }
    if (fence) continue;
    if (/^##\s/.test(line)) {
      const heading = markdown[next++];
      if (heading) toc.push(heading);
      continue;
    }
    const jsx = JSX_H2.exec(trimmed);
    if (jsx) toc.push({ depth: 2, slug: jsx[1], text: jsx[2].replace(/<[^>]+>/g, '').trim() });
  }
  // Anything collected but not matched in the source (shouldn't happen) still shows.
  return [...toc, ...markdown.slice(next)];
}

/**
 * The glyph on each help index card (design 04-help), keyed by the card's href.
 * Cards without an entry fall back to `alert`.
 */
export const HELP_CARD_GLYPHS: Readonly<Record<string, GlyphName>> = {
  '/help/install': 'download',
  '/help/icloud': 'cloud',
  '/help/xcode': 'hammer',
  '/help/runtime-status': 'alert',
  '/help/deleting-runtimes': 'trash',
  '/help/runtime-status#cant-delete': 'lock',
  '/help/simulators': 'phone',
  '/help/simctl': 'refresh',
  '/help/simctl-errors': 'warning',
  '/help/release-data': 'cloudOff',
  '/help/keyboard-shortcuts': 'keyboard',
  '/help/copy-and-export': 'copy',
};
