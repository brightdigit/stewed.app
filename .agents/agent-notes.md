# Agent Notes

Running log of the maintainer’s corrections and standing always/never directives for this repo.

How to use this file:
- **Read it at the start of every session, before doing any work.**
- **Append proactively.** Whenever the maintainer corrects you or gives an always/never instruction, add one line here without being asked.
- One line per entry. Newest entries go at the bottom.
- When a directive supersedes an earlier one, update or remove the stale line. Don’t leave both.
- Project facts and context (not directives) go in `.agents/memory/` instead. See `.agents/memory/MEMORY.md`.

Format: `- YYYY-MM-DD: <directive>`

---

- 2026-10-31: `.agents/` is the real directory and `.claude` is a symlink to it; `AGENTS.md` is the real file and `CLAUDE.md` a symlink to it. The spec is `.agents/WEBSITE.md`, designs are `.agents/designs/`. Never store project memory in a native or global memory store; use `.agents/memory/`.
- 2026-10-31: The site launches in the beta state. Keep the coming-soon state working, but never make it the default. Exception (2026-12-10): until the first real release, main’s deploy build hides the sample releases.json (`HIDE_SAMPLE_RELEASES=1`) and ships coming-soon.
- 2026-10-31: Agents open PRs and never merge them. One branch per issue (`<issue#>-<slug>`); stack dependent PRs on their parent issue’s branch; independent ones target `v0.26.1101`.
- 2026-10-31: Never add Claude/agent GitHub workflows (`claude.yml`, `claude-code-review.yml`).
- 2026-10-31: stewed.app is Stewed’s Sparkle appcast host. Stewed’s release CI writes only `src/data/releases.json` (through a staging PR since 2026-11-27); the site generates `/appcast.xml`, `/releases` and the download CTA from it. Never hard-code a version, build or download URL elsewhere.
- 2026-10-31: Help URLs the app uses (WEBSITE.md §9.1) must never 404 and must keep their anchors. Rename only with a redirect page at the old path.
- 2026-10-31: Never overclaim. Everything the site says about the app must be true of the app SPEC’s v1 scope (brightdigit/Stewed `docs/SPEC.md`).
- 2026-11-02: Visual direction is the round-2 A1 System Blueprint hybrid per REVIEW.md: system fonts, blue only for hero / How Stewed decides / closing CTA, blur on nav only; no fake Xcode chrome or console (A2) and no glass bands (A3).
- 2026-11-24: App icons, screenshots and press images are generated in brightdigit/Stewed (`make web-assets` → `Marketing/Web/`, modelled on MonthBar). Copy them by hand into `src/assets/app/` (as month.bar does); don’t add a sync script. Use the app script’s file names and folders unchanged, on the site and for press downloads; never rename them.
- 2026-11-26: The DMG and zip are GitHub Release assets on this repo, one Release per build (pre-release for betas). Download URLs stay opaque in releases.json. (Supersedes 2026-10-31’s “hosting is undecided”.)
- 2026-11-27: Stewed’s release CI stages builds (draft Release + a releases.json PR) and never pushes to `main`; the maintainer’s merge publishes. The CI release App is never a bypass actor on `main`’s ruleset.
- 2026-11-27: This repo goes public, with Pages, for the first beta. brightdigit/Stewed stays private, so `REPO_PUBLIC` stays false.
- 2026-12-09: Settle facts about the app (license, packages, scope) from brightdigit/Stewed (`LICENSE`, `docs/SPEC.md`) with `gh` before asking the maintainer.
- 2026-12-09: Blueprint drawing labels (`.dwg`) are SF Mono, sentence case, no uppercase or tracking, so they read as Apple-developer native. The hero icon is 160 px.
- 2026-12-09: The beta is requested through BrightDigit’s Buttondown newsletter form (tags in `BETA_SIGNUP.tags`), inline in the home page’s Hero and Closing CTAs (`DownloadCta`), with `LaunchBanner` linking to `/#download`. The privacy page names Buttondown.
- 2026-12-09: Stewed is free and MIT-licensed with no paid tier (WEBSITE.md §1.4). Keep “Price Free” everywhere; never add pricing, licence keys, purchase/Pro wording, or Sponsors perks/nagging (#39), and keep cross-promotion (#40) to outbound links only.
- 2026-12-10: The beta sign-up button reads “Join the Waitlist” (banner: “Join the waitlist”), not “Request the Beta”.
- 2026-12-10: The home hero screenshot is a scroll-driven walkthrough (cursor → trash → confirmation sheet → Delete), ported from mistico.dev’s HeroSequence; the static pins and sheet stay the no-JS / reduced-motion fallback.
- 2026-12-10: The home page’s savings pie (HomeSavings, after the hero) is abstract (no GB figures) and 3D, animated on scroll.
- 2026-12-10: Home hero fold (R10.1): no launch banner on `/`; h1 “Safely delete old betas.” on one line; one-line lede; version, requirements and release links merged into one meta line under the CTA. Measure the submit button, not the form.
- 2026-12-10: CI workflows run on `pull_request` only, never also on `push` to branches. deploy.yml keeps `push: main` because that run is the deploy.
- 2026-12-10: One email form only (Join the Waitlist), sending Buttondown tags `stewed` and `stewed-beta-261210`; no separate newsletter form.
- 2026-12-10: The maintainer approved cookie-free Plausible analytics on stewed.app (`ANALYTICS.provider = 'plausible'`, one switch in `src/config.ts`). Website only: never in the app, on `/appcast.xml` or on Sparkle’s `/releases/{tag}/` notes pages. Any analytics change updates the privacy page in the same PR. Only real DMG/zip links are “Download” events; the Nav pill and press kit never are. (Supersedes 2026-10-31’s “No analytics on the site for now”.)
- 2026-12-10: The coming-soon CTA is the Join the Waitlist form alone, in the hero and the closing section. Never show a disabled “Not available yet” button.
- 2026-12-10: A CI failure on `main` is fixed with a `fixup!` commit pushed straight to `main` (an exception to branch + PR); never force-push `main`.
