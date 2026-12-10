# Hero walkthrough comes from mistico.dev

- `src/components/HeroSequence.astro` + `src/scripts/hero-sequence.ts` are a port of mistico.dev's hero sequence (`../mistico.dev/…/src/scripts/hero-sequence.ts`, commit 87e9f83). Changes from the original: each frame's target is its own click segment (so the last frame's Delete click plays), and `.is-started` fades the static pins/leaders/sheet.
- Frame targets are % of the 2560 × 1600 window canvas; re-measure them if the app's `make web-assets` screenshots change layout.
- `.home-hero` uses `overflow: clip`, not `hidden`: `hidden` makes a scroll container and breaks `position: sticky`.
- Gotcha: Astro's CSS minifier folds `animation-timeline` into the `animation` shorthand, which browsers reject. Put `animation-timeline` in a separate rule (see HomeSavings).
