# Help articles: MDX headings and fixed anchors

Recorded 2026-11-01 (issue #4).

- Help articles are `.mdx` so they can use `Kbd`, `StatusDot`, `CommandBox` and the `src/components/help/Help*` components.
- Astro 7’s Markdown processor (satteri) collects `## Markdown` headings for `render().headings`, but **not** JSX headings such as `<h2 id="cant-delete">…</h2>`. Heading attributes (`## Title {#id}`) are off, and braces are expressions in MDX anyway.
- So an article that needs an anchor the app hard-codes writes a JSX `<h2 id="…">` on its own line, and `helpToc()` in `src/lib/help.ts` (tested) re-reads the MDX source to slot it into the “On this page” TOC. `runtime-status`’s `#cant-delete` works this way; never turn it back into `## Runtimes you can’t delete` (that slug is `runtimes-you-cant-delete`).
- `related` entries are help slugs or the site paths in `HELP_RELATED_SITE_PAGES`; `resolveRelated()` throws at build time for anything else.
