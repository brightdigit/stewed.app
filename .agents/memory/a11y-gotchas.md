# Accessibility gotchas found while scaffolding

Recorded 2026-11-01 (issue #1). Both are in WEBSITE.md §18 too.

- **Links in running text must be underlined.** The brand red link (`--color-accent-text`) is only 1.9:1 against body text, so axe’s `link-in-text-block` fails and Lighthouse accessibility drops below 0.95. `.prose a` in `src/styles/global.css` is underlined (subtle 40% decoration). Any text link outside `.prose` that sits inside a sentence needs the same treatment; standalone links (nav, cards, buttons) don’t.
- **No `aria-label` on `<kbd>`.** It’s a generic element, so axe reports `aria-prohibited-attr`. `Kbd.astro` renders the glyphs `aria-hidden` plus visually hidden spoken text (“Option Command B”).
- `/404.html` is `noindex`, which fails Lighthouse SEO’s `is-crawlable`; `lighthouserc.json` exempts only that URL from the SEO budget (`assertMatrix`).
- Sidebar group labels in HelpLayout are `<p>`, not headings, so the article’s `h1` is the first heading on the page.
