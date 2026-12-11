# Project Memory

This directory is the memory store for this project. It **replaces any native or global agent memory** (for example Claude Code’s `~/.claude/projects/<project>/memory/`, Cursor “memories”, or similar). Project memories go here so they’re versioned and visible to the maintainer and every other agent.

Convention:
- One markdown file per fact worth remembering: decisions, constraints, gotchas, and context you can’t derive from the code, `.agents/WEBSITE.md` or git history.
- Give each file a short kebab-case name and add a one-line entry to the index below: `- [Title](file.md) — one-line hook`.
- Use absolute dates.
- If a memory turns out to be wrong or stale, update or delete the file and its index line.
- Corrections and always/never directives from the maintainer go in `.agents/agent-notes.md`, not here.

## Index

- [Reference sites](reference-sites.md) — atleast.app is the stack/CI/layout reference; month.bar gave hero order, ContentLayout, LaunchBanner, press kit and 404
- [releases.json and the appcast](releases-appcast-contract.md) — Stewed’s release CI stages each build (draft Release + releases.json PR); the merge publishes; the site derives /appcast.xml, /releases and the CTA; URLs are opaque
- [Help URL contract](help-url-contract.md) — the app hard-codes 11 `/help` paths plus `#cant-delete`; check-links enforces them
- [Stale app mockups](stale-app-mockups.md) — old exported mockups are wrong; since 2026-11-24 the site uses real app captures (delete sheet cropped from the full window); 04-runtime-menu not used yet
- [Go-live plan](go-live-plan.md) — this repo public at the first beta (Stewed stays private, REPO_PUBLIC off), Pages + DNS + main ruleset, first staging PR replaces the sample, SUFeedURL check
- [Toolchain pins](toolchain-pins.md) — exact npm pins, TypeScript 6 (not 7) for @astrojs/check, Makefile falls back to npm without mise, running lhci with Playwright Chromium
- [Accessibility gotchas](a11y-gotchas.md) — underline links in running text (`link-underline` utility), no aria-label on <kbd>, 404 exempt from the SEO budget, focusable scroll regions, dark accent-text now #E05A4C
- [Release-state fixtures](release-state-fixtures.md) — fixtures for released/comingSoon, swap one over releases.json to preview a state; `*` prefixes in check-links.allow
- [Releases pages](releases-pages.md) — notes rendering in lib/release-notes.ts; GitHub URLs can’t live in src/lib (guard test); filter hidden without JS; fixture-swap for screenshots
- [Help MDX headings](help-mdx-headings.md) — JSX `<h2 id>` isn’t collected by Astro; `helpToc()` adds it to the TOC; `related` is validated by `resolveRelated()`
- [MDX inline component whitespace](mdx-inline-component-whitespace.md) — an inline Astro component in MDX prose leaks spaces before punctuation; render it as one expression on one line
- [QA screenshots and checks](qa-screenshots.md) — scroll before full-page shots (lazy images), axe in dark mode via node_modules/axe-core, Lighthouse on non-listed pages
- [System Blueprint designs](system-blueprint-designs.md) — issue #19 hybrid, render-only fonts, the tight 640/760 fold budget, how the build organises tokens/CSS, `@source not .agents`
- [App assets](app-assets.md) — icons/screenshots come from brightdigit/Stewed `make web-assets`; rsync Marketing/Web/ into src/assets/app/ by hand, keep the script's names; press files published from there
- [Pain-point research](pain-point-research.md) — .agents/research/pain-points.md (2026-11-24); which copy it changed; never claim Stewed fixes runtimes that come back or orphaned runtimes
- [Hero walkthrough](hero-walkthrough.md) — ported from mistico.dev; overflow: clip; animation-timeline minifier gotcha
- [GitHub PR stacks](gh-stack.md) — gh stack link needs --base v0.26.1101 or it retargets the bottom PR to main
- [Buttondown waitlist form](buttondown-waitlist.md) — 2026-12-10 (#41): one form only, BETA_SIGNUP.tags `stewed` + `stewed-beta-261210`, embed=1, comingSoon shows it too, privacy build guard renders tags from config
- [Plausible website analytics](plausible-analytics.md) — approved 2026-12-10 (#37); one switch in config, CSP origins derived from it, never on Sparkle notes pages; event list in WEBSITE.md §17.1
