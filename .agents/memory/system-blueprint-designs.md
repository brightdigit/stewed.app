# System Blueprint designs (issue #19)

Recorded 2026-11-02.

- The designs in `.agents/designs/` are the round-2 A1 hybrid with every REVIEW.md change applied; v1 is in `designs/v1-original/` (its images load from `../assets/`).
- The PNGs were rendered on Linux with a `RENDER-ONLY` font block (local Inter, Inter Display, JetBrains Mono as SF stand-ins). Never copy that block into the site; SF is narrower, so real line lengths are slightly shorter.
- The hero’s fold budget is tight: at 1440×900 the download button ends at 637 px (limit 640) and the screenshot starts at 749 (limit 760). Anything added above the CTA must give back the same height. Measure with Playwright, not from full-page PNGs.
- The generator scripts lived in a session scratchpad and aren’t in the repo; the standalone HTML files are the source.
- Proposed token change waiting on Leo: dark `--accent-text` `#E05A4C` (see `a11y-gotchas.md`).
