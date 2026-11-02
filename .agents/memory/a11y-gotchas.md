# Accessibility gotchas found while scaffolding

Recorded 2026-11-01 (issue #1). Both are in WEBSITE.md §18 too.

- **Links in running text must be underlined.** The brand red link (`--color-accent-text`) is only 1.9:1 against body text, so axe’s `link-in-text-block` fails and Lighthouse accessibility drops below 0.95. `.prose a` in `src/styles/global.css` is underlined (subtle 40% decoration). Any text link outside `.prose` that sits inside a sentence needs the same treatment; standalone links (nav, cards, buttons) don’t.
- **No `aria-label` on `<kbd>`.** It’s a generic element, so axe reports `aria-prohibited-attr`. `Kbd.astro` renders the glyphs `aria-hidden` plus visually hidden spoken text (“Option Command B”).
- `/404.html` is `noindex`, which fails Lighthouse SEO’s `is-crawlable`; `lighthouserc.json` exempts only that URL from the SEO budget (`assertMatrix`).
- Sidebar group labels in HelpLayout are `<p>`, not headings, so the article’s `h1` is the first heading on the page.
- Recorded 2026-11-01 (issue #8): outside `.prose`, give in-sentence links the `link-underline` utility (global.css), which has `.prose a`’s values. Don’t hand-roll `underline decoration-…` classes.
- A horizontally scrolling element needs `tabindex="0"` (axe `scrollable-region-focusable`); CommandBox’s `<code>` has it because long commands scroll at 390 px.
- Anything between Nav and `<main>` must be a landmark (axe `region`): LaunchBanner is an `<aside aria-label>`.
- **Built 2026-11-02 (issue #19), pending Leo’s confirmation in the PR:** dark `--accent-text` is `#E05A4C` in `global.css`; axe passes in dark at 1440 and 390 on every page. History: WEBSITE.md §5.1 now sets dark `--color-accent-text` to `#E05A4C`. Background: the dark `--color-accent-text` `#DA4B3E` passes AA only on the page background (4.68:1). On `bg-alt`, `surface` and `accent-soft` it’s 4.15–4.40:1, so axe fails dark-mode help sidebars, press Copy buttons and the releases “Latest” badge. §5.1 makes the token normative; a change (e.g. `#E05A4C`, ≥ 4.7:1 on all four) is waiting on the maintainer. Lighthouse runs light mode only, so it doesn’t catch this.
