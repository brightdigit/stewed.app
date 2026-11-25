# Toolchain pins and the no-mise fallback

Recorded 2026-11-01 (issue #1 scaffold).

- Dependencies are pinned to exact versions (`npm install --save-exact`): Astro 7.4.4, Tailwind 4.3.3, `@astrojs/mdx` 8.1.2, `@astrojs/sitemap` 3.7.4, vitest 5.0.5, `@lhci/cli` 0.15.1, sharp 0.35.5.
- **TypeScript is pinned to 6.x, not 7.** `@astrojs/check` 0.9.12 (needed for `astro check`, which `npm run build` runs) has a peer range of `^5 || ^6`. Bump to 7 only when `@astrojs/check` allows it.
- `package.json` carries atleast.app’s `overrides` for `@lhci/cli`/`lighthouse` transitive deps. `npm audit` still reports issues, all inside Lighthouse CI’s dev-only tree.
- Agent containers may have Node but no mise. The `Makefile` uses `mise exec -- npm` when `mise` is on `PATH` and plain `npm` otherwise. Node 24 stays pinned in `.mise.toml` and CI; the scaffold was also verified on Node 22.23.4, the minimum Astro 7.4 accepts.
- Lighthouse runs locally with Playwright’s Chromium: `CHROME_PATH=$(node -e "console.log(require('playwright').chromium.executablePath())") npx lhci autorun --collect.settings.chromeFlags="--no-sandbox --headless=new" --upload.target=filesystem --upload.outputDir=/tmp/lhci`.
- In a non-interactive shell (agents, CI), Astro 7’s `astro dev` / `astro preview` (so `make dev` / `make preview`) detach and print “Dev server running at http://localhost:<port> (pid …)”; the port may not be 4321. Stop them with `npx astro dev stop` / `npx astro preview stop`.
