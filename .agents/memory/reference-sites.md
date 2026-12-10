# Reference sites

Recorded 2026-10-31, when the spec was written.

- **atleast.app** (brightdigit/atleast.app, local `/home/user/brightdigit/atleast.app`) is the main reference: Astro 7 + Tailwind 4 via `@tailwindcss/vite`, Node 24 in `.mise.toml`, the `make` front door (`NPM := mise exec -- npm`), `@astrojs/sitemap`, `lighthouserc.json` thresholds (a11y 0.95, others 0.9), `.github/workflows/deploy.yml` and `lighthouse.yml`, `scripts/check-links.js`, `scripts/generate-press-kit-zip.js`, the `PRIMARY_CTA` single-switch idea in `src/config.ts`, the Nav (sticky blur, `<details>` mobile menu), the centred Footer with the BrightDigit logo, and FeatureRow.
- **month.bar** (local `/home/user/brightdigit/month.bar`, a macOS menu bar app’s site): hero order (icon → name → subtitle → description → CTA → screenshot), Apple-grey neutrals, `ContentLayout` with breadcrumb, `LaunchBanner`, press kit sections and colour swatches, 404, and the Terms of Use text (minus its non-commercial limit and App Store EULA section).
- Not copied: their `claude.yml` / `claude-code-review.yml` workflows, App Store badges, atleast.app’s lead/outreach tooling. Plausible was adopted later (2026-12-10, see [plausible-analytics.md](plausible-analytics.md)).
