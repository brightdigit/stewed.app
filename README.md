# stewed.app

The website for [Stewed](https://stewed.app), a free Mac app by BrightDigit that safely deletes old beta simulator runtimes. It also hosts Stewed’s Sparkle update feed (`/appcast.xml`) and the help pages the app links to.

Static site: Astro + Tailwind on GitHub Pages.

- Spec: [`.agents/WEBSITE.md`](.agents/WEBSITE.md)
- Designs: [`.agents/designs/`](.agents/designs/)
- Agent guide: [`AGENTS.md`](AGENTS.md)

## Develop

Tools are pinned in `.mise.toml` (run `mise install` once). Use `make`:

```bash
make install
make dev
make build && make check-links
make test
```

`src/data/releases.json` is written by Stewed’s release CI. Don’t edit it by hand.

© 2026 BrightDigit.
