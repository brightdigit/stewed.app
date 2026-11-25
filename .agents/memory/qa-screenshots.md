# QA screenshots and checks

Recorded 2026-11-01 (issue #8).

- Full-page Playwright screenshots miss `loading="lazy"` images (home features, press screenshots) unless you scroll the page to the bottom first and wait for `networkidle`.
- axe-core is already in `node_modules` (Lighthouse’s dependency): inject `node_modules/axe-core/axe.min.js` with `page.addScriptTag` and run it with `colorScheme: 'dark'` too, because Lighthouse only checks light mode.
- Lighthouse on pages outside `lighthouserc.json` (other help articles, `/terms`, `/releases/{tag}/`): copy the config to a scratch file, change `collect.url`, and add `/releases/v…/` to the SEO-exempt matrix entry (they’re `noindex`, so `is-crawlable` fails, 0.66).
