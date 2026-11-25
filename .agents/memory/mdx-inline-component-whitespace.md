# MDX inline components and stray spaces

Recorded 2026-11-01 (issue #6).

An Astro component used inline in MDX prose (for example `<LegalDownloadHosts />.` in `privacy.mdx`) renders its template's line breaks and indentation as text, so the page reads “Sample download host .”. Write the component's output as a single expression on one line with no surrounding whitespace (see `src/components/LegalDownloadHosts.astro`), and check the built HTML.
