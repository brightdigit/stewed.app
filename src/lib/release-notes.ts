// Release-notes rendering and the small formatting helpers the releases pages use
// (WEBSITE.md §6.4, §14). Pure and unit-tested (release-notes.test.ts).
//
// Notes are Markdown written by Stewed’s release CI. They render at build time with:
// - raw HTML escaped, never passed through;
// - links kept, but only http(s), mailto, root-relative and fragment links (anything
//   else, such as javascript:, renders as plain text);
// - images rendered as their alt text (no third-party requests from the notes pages);
// - headings demoted so the biggest is h3 by default (the entry title is the h2);
// - list items that start with **New:**, **Improved:** or **Fixed:** get a small label.
import { Marked, type Tokens } from 'marked';
import type { Release, ReleaseState } from './releases';

/** The list-item prefixes that render as labels, e.g. `- **Fixed:** …`. */
export const RELEASE_NOTE_LABELS = ['New', 'Improved', 'Fixed'] as const;

export type ReleaseNoteLabel = (typeof RELEASE_NOTE_LABELS)[number];

export interface RenderNotesOptions {
  /** The level a `#` heading in the notes becomes (default 3). Deeper ones follow, capped at 6. */
  topHeadingLevel?: 2 | 3 | 4;
}

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ESCAPES[c]!);
}

/** True for hrefs the notes may link to. */
export function isSafeNotesHref(href: string): boolean {
  const trimmed = href.trim();
  if (trimmed.startsWith('#')) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    return ['https:', 'http:', 'mailto:'].includes(new URL(trimmed).protocol);
  } catch {
    return false;
  }
}

function createParser(topHeadingLevel: number): Marked {
  const parser = new Marked({ gfm: true, breaks: false });
  parser.use({
    renderer: {
      // Raw HTML, block or inline, is shown as text.
      html(token: Tokens.HTML | Tokens.Tag) {
        const escaped = escapeHtml(token.text);
        return 'block' in token && token.block ? `<p>${escaped.trimEnd()}</p>\n` : escaped;
      },
      heading(token: Tokens.Heading) {
        const level = Math.min(6, token.depth + topHeadingLevel - 1);
        return `<h${level}>${this.parser.parseInline(token.tokens)}</h${level}>\n`;
      },
      link(token: Tokens.Link) {
        const text = this.parser.parseInline(token.tokens);
        if (!isSafeNotesHref(token.href)) return text;
        const title = token.title ? ` title="${escapeHtml(token.title)}"` : '';
        return `<a href="${escapeHtml(token.href.trim())}"${title}>${text}</a>`;
      },
      image(token: Tokens.Image) {
        return escapeHtml(token.text);
      },
    },
  });
  return parser;
}

const LABEL_PATTERN = new RegExp(`<li>(<p>)?<strong>(${RELEASE_NOTE_LABELS.join('|')}):</strong>\\s*`, 'g');

/** Render one release’s Markdown notes to HTML (see the file comment for the rules). */
export function renderReleaseNotes(markdown: string, options: RenderNotesOptions = {}): string {
  const html = createParser(options.topHeadingLevel ?? 3).parse(markdown, { async: false });
  return html.replace(
    LABEL_PATTERN,
    (_match, paragraph: string | undefined, label: string) =>
      `<li class="release-note-labelled"><span class="release-note-label release-note-label-${label.toLowerCase()}">${label}</span>${paragraph ?? ''}`,
  );
}

/** A size in decimal megabytes, e.g. 18 900 000 bytes → “18.9 MB”. */
export function formatMegabytes(bytes: number): string {
  const mb = bytes / 1_000_000;
  const text = mb >= 100 ? mb.toFixed(0) : mb.toFixed(1);
  return `${text} MB`;
}

/** The publication date as shown on the releases pages, e.g. “November 6, 2026” (UTC). */
export function formatReleaseDate(release: Pick<Release, 'date'>): string {
  return new Date(release.date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * Whether a release gets the “Latest” badge (WEBSITE.md §14.1): the latest stable,
 * and the latest beta in the beta state. A beta newer than the latest stable in the
 * released state isn’t marked: “Latest” means what most people should run.
 */
export function isLatestRelease(release: Pick<Release, 'build'>, state: ReleaseState): boolean {
  if (state.state === 'released') return release.build === state.latestStable.build;
  if (state.state === 'beta') return release.build === state.latestBeta.build;
  return false;
}
