# AGENTS.md

Guidance for coding agents working in this repository. `CLAUDE.md` is a symlink to this file, and `.claude` is a symlink to `.agents`.

## Project

The marketing, help, download and update-feed website for **Stewed**, a free, MIT-licensed Mac app (macOS 27+) by BrightDigit that safely deletes old beta simulator runtimes. The app lives in [brightdigit/Stewed](https://github.com/brightdigit/Stewed). This site is a static site on GitHub Pages at **https://stewed.app**.

The site also hosts Stewed’s **Sparkle appcast** (`/appcast.xml`) and the **help pages the app links to** (`/help/…`). Both are contracts with the app, so treat them as an API, not as marketing copy.

**Read these before writing anything:**

1. `.agents/WEBSITE.md`: the spec, and the source of truth for pages, copy rules, data, the appcast and CI.
2. `.agents/agent-notes.md`: the maintainer’s standing directives.
3. `.agents/memory/MEMORY.md`: project memory.
4. `.agents/designs/`: the screen mockups (`README.md`, one HTML + PNG per screen, `assets/`). Where a design disagrees with `WEBSITE.md`, the spec wins.

For facts about the app itself, the source of truth is the app’s `docs/SPEC.md` in brightdigit/Stewed. Never describe a feature the app SPEC doesn’t have (v1 scope).

## Stack

- **Astro 7** (static output) with **Tailwind CSS 4** through `@tailwindcss/vite`.
- **TypeScript**, strict (`astro/tsconfigs/strict`).
- **Node 24**, pinned in `.mise.toml`.
- `@astrojs/sitemap`, Lighthouse CI (`@lhci/cli`), `archiver` for the press-kit zip, `vitest` for unit tests, and `zod` for data validation.
- Content in Astro content collections (Markdown/MDX) for help articles and legal pages.
- No backend, no CMS, no cookies. Cookie-free Plausible analytics on the website only (`ANALYTICS` in `src/config.ts`).

## Commands

Always go through `make` (or `mise exec -- npm …`). Don’t call `npm` directly; it may not be on `PATH`. The `Makefile` uses `mise exec -- npm` when `mise` is installed and falls back to the `npm` on `PATH` otherwise (agent containers often have Node but no mise).

```bash
make install      # install dependencies (npm ci)
make dev          # dev server
make build        # production build into dist/ (validates src/data/releases.json; generates the press-kit zip)
make preview      # serve dist/
make test         # unit tests (vitest): releases schema, release state, appcast
make check-links  # internal link check over dist/, plus the app's required help URLs (run after make build)
make check-schema # JSON-LD on every page: types, required fields, per-page types (run after make build)
make check-csp    # every page's forms, scripts and styles are allowed by its CSP meta tag (run after make build)
make lighthouse         # Lighthouse CI against dist/ (mobile emulation)
make lighthouse-desktop # Lighthouse CI against dist/ (desktop emulation)
make check-deploy # builds with sample release data hidden, then refuses placeholder data / hosts (CI runs the check on main only)
```

Before opening a PR: `make build`, `make check-links`, `make check-schema`, `make check-csp` and `make test` must pass.

## Structure

```
astro.config.mjs, tailwind via @tailwindcss/vite, tsconfig.json, .mise.toml, Makefile
lighthouserc.json
public/CNAME                      stewed.app
public/                           favicons, OG image, robots.txt, press assets
scripts/check-links.js            internal link + required-URL check
scripts/validate-schema.mjs       JSON-LD check over dist/ (CLI for scripts/lib/validate-schema.js)
scripts/check-csp.js              CSP check: forms, inline scripts and styles vs. each page's CSP meta
scripts/lib/                      pure, unit-tested helpers for the scripts (JSON-LD rules, CSP check, staged releases, site checks)
scripts/publish-staged-releases.js  deploy step: publishes the draft Releases releases.json lists
scripts/generate-press-kit-zip.js prebuild: public/downloads/stewed-press-kit.zip
src/config.ts                     every site switch and constant (see WEBSITE.md §4)
src/data/releases.json            WRITTEN BY STEWED'S RELEASE CI, via staging PRs (see below)
src/lib/releases.ts               schema, validation and release-state derivation (pure, tested)
src/lib/appcast.ts                Sparkle appcast rendering (pure, tested)
src/pages/appcast.xml.ts          /appcast.xml endpoint
src/content/help/                 help articles (Markdown/MDX)
src/content/legal/                privacy and terms
src/components/, src/layouts/, src/styles/global.css
.github/workflows/deploy.yml      build on every PR; on push to main, publish staged Releases, then deploy to Pages
.github/workflows/lighthouse.yml  Lighthouse on every PR (pull_request only)
```

## `src/data/releases.json` is written by Stewed’s release CI

- Stewed’s release job (a GitHub App) **stages** every build, **beta and stable**: a draft Release on this repo plus a PR adding its entry. The maintainer’s merge publishes it, and the deploy publishes the draft first (`WEBSITE.md` §21). It’s the only writer in normal operation, and it never pushes to `main`.
- Agents never hand-edit release entries, except the clearly fake sample data that ships before the first real release, and only inside an issue that asks for it.
- Every page, the download CTA, `/releases` and `/appcast.xml` read this file. Never hard-code a version, build, date, download URL or file name anywhere else.
- Download URLs are **opaque absolute `https` URLs**. The binaries are this repo’s GitHub Release assets, but the site never builds a URL from a pattern: it uses the URLs the entry gives.
- Changing the schema is a breaking change for the app’s release job. Update `WEBSITE.md` and open an issue in brightdigit/Stewed in the same PR.

## Help URLs are an API

The app hard-codes the `/help/…` paths listed in `WEBSITE.md` §9.1. They must never 404, and their anchors must stay. `make check-links` fails if one is missing. Rename an article only with a redirect page at the old path.

## Workflow

- Integration branch: **`v0.26.1101`** (GitHub milestone of the same name, if it exists). `main` is what’s deployed.
- One branch per issue, named `<issue#>-<slug>`. Work in your own git worktree.
- **Stacked PRs:** a dependent issue’s branch is cut from its parent issue’s branch, and its PR targets that branch. Independent issues target `v0.26.1101`. Each issue body names its base.
- After a parent is squash-merged, rebase onto the new base before asking for review.
- **Agents open PRs and never merge them.** The maintainer reviews and merges.
- Every PR description includes: what changed, the `make build` / `make check-links` / `make check-schema` / `make check-csp` / `make test` results, and Playwright screenshots of the changed pages (light and dark, desktop and 390 wide) next to the matching design PNG, with any differences explained.
- Don’t add Claude/agent GitHub workflows (`claude.yml`, `claude-code-review.yml`).
- Never commit secrets. The repo will be public.

## Copy rules

- Plain, short sentences. Say what the app does, not how great it is.
- Curly quotes and apostrophes (“ ” ‘ ’), a real ellipsis (…), `▸` for menu paths (Stewed ▸ Settings…), and Mac key glyphs in `<kbd>` (⌘ ⌥ ⇧ ⌃ ⌫).
- **Never overclaim.** Every statement about the app must be true of the app SPEC’s v1 scope. No “Download Final Release”, “Move to Runtime”, “New Simulator” or App Store claims. Privacy copy must match the app’s real network surface (WEBSITE.md §11).
- The site uses cookie-free Plausible analytics, never in the app or on Sparkle’s `/appcast.xml` and `/releases/{tag}/` pages. If analytics ever change, the privacy page changes in the same PR.
- Footer: © 2026 BrightDigit.

## Key details

- Company: BrightDigit (legal name BrightDigit, LLC, Michigan).
- Support and press email: `support@stewed.app` (one address, in `src/config.ts`).
- Homebrew: `brew install --cask brightdigit/tap/stewed` (tap repo `brightdigit/homebrew-tap`), stable releases only.

## Memory & Corrections Convention

These two in-repo files are the source of truth for how to work here. Both are committed.

- **`.agents/agent-notes.md`**: an append-only log of the maintainer’s corrections and always/never directives, one dated line each, newest at the bottom. Whenever you get a correction or a standing instruction, append a line proactively, without being asked. If a new directive supersedes an old line, update or remove the old one.
- **`.agents/memory/`**: project memory. One markdown file per fact (decisions, constraints, gotchas, context not derivable from the code or git history), each with a one-line entry in `.agents/memory/MEMORY.md`. Update or delete memories that turn out to be wrong.
- **Read both before doing any work.**
- **Never store project memories in a native or global memory system** (for example `~/.claude/projects/…/memory/`). Write them here.
