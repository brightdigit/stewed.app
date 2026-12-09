# System Blueprint designs (issue #19)

Recorded 2026-11-02.

- The designs in `.agents/designs/` are the round-2 A1 hybrid with every REVIEW.md change applied; v1 is in `designs/v1-original/` (its images load from `../assets/`).
- The PNGs were rendered on Linux with a `RENDER-ONLY` font block (local Inter, Inter Display, JetBrains Mono as SF stand-ins). Never copy that block into the site; SF is narrower, so real line lengths are slightly shorter.
- The hero’s fold budget is tight: at 1440×900 the download button ends at 637 px (limit 640) and the screenshot starts at 749 (limit 760). Anything added above the CTA must give back the same height. Measure with Playwright, not from full-page PNGs.
- The generator scripts lived in a session scratchpad and aren’t in the repo; the standalone HTML files are the source.
- Proposed token change waiting on Leo: dark `--accent-text` `#E05A4C` (see `a11y-gotchas.md`).

## Built (2026-11-02, issue #19 PR)

- Tokens are spec-named raw variables on `:root` in `src/styles/global.css` (`--accent`, `--bp-1`, `--on-bp-2`, `--tint`…), exposed to Tailwind as `--color-*` with `@theme inline`. Use the raw names (`var(--text)`) in component CSS; `var(--color-*)` isn’t emitted.
- Shared primitives (`.wrap`, `.band`, `.paper`/`.paper-grid`, `.card`, `.btn`, `.btn-2`, `.pill`, `.dot-*`, `.glyph`, `.shead`, `.crumbs`, `.ofb`, `.cmd`, `.prose`, `.aside`, the nav blur) live unlayered in `global.css`. Each component keeps its own rules in `<style is:global>` under a component class. Don’t name a class `grid`, `group`, `note` or `contents`: they collide with Tailwind utilities or other components (hence `.paper-grid`, `.help-group`, `.beta-note`).
- `.wrap` sets `padding: 0 40px`; a layout class on the same element that needs vertical padding must use `.wrap.your-class` or it loses to source order.
- `global.css` has `@source not` for `.agents` and `.claude` (symlink): otherwise Tailwind turns words in the spec and mockups (e.g. “backdrop-filter”) into unused utilities, and the R5.2 grep finds a stray `.backdrop-filter` selector.
- Fold measured in this container (system-ui resolves to Inter here): CTA bottom 637.9 px and screenshot top 749.6 px at 1440×900 and 1280×800; 652 at 390×844. Re-measured 2026-12-09 on macOS after the 160 px hero icon (hero top padding cut to 12 px): 638.0 / 749.7 at 1440×900 and 1280×800, 596 at 390×844. `released` 598/710, `comingSoon` 632/719.
