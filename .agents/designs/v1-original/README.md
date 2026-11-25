# stewed.app design mockups

> **Superseded on 2026-11-02 (issue #19).** These are the original v1 mockups, kept for reference. The current designs are the System Blueprint set in `../`. Images load from the shared `../assets/` folder.
>
> These mockups predate the spec. Where they disagree with `.agents/WEBSITE.md` (see its §5.6 and §24), the spec wins.

Static mockups for the Stewed marketing, help and download site. Each screen is one standalone HTML file with inline CSS. There are no external requests: the only images are the local files in `assets/`. Each PNG is a Playwright render of its HTML. These are design references for the Astro + Tailwind build on GitHub Pages, not the site itself.

The sample versions, dates and release notes are placeholders. They follow SPEC §10.2's worked sequence (builds 10 to 14), so every page agrees.

## Screens

| File | URL | What it shows |
|---|---|---|
| `01-home.html` / `.png` | `/` | Home, desktop 1440, light, **stable** state |
| `02-home-dark.png` | `/` | Same page, `prefers-color-scheme: dark` |
| `03-home-mobile.png` | `/` | 390 wide, light (rendered @2x) |
| `12-home-beta-only.png` | `/` | Top of the home page in the **beta-only** state |
| `13-home-coming-soon.png` | `/` | Top of the home page in the **coming soon** state |
| `04-help.html` / `.png` | `/help` | Help index |
| `05-help-article.html` / `.png` | `/help/deleting-runtimes` | Representative article, "Deleting runtimes safely" |
| `14-help-article-mobile-dark.png` | `/help/deleting-runtimes` | The same article at 390 wide, dark |
| `06-releases.html` / `.png` | `/releases` | Release notes, with stable and beta tags |
| `07-privacy.html` / `.png` | `/privacy` | Privacy policy |
| `08-support.html` / `.png` | `/support` | FAQ and contact |
| `09-terms.html` / `.png` | `/terms` | Terms of use (**draft, needs review**) |
| `10-press.html` / `.png` | `/press` | Press kit |
| `11-404.html` / `.png` | `/404` | Not found |
| (no design) | `/appcast.xml` | Sparkle feed, with stable items and `sparkle:channel="beta"` items |

To switch the home page's release state, open `01-home.html` and set `data-release` on `<html>` to `stable`, `beta` or `soon`.

## Help URLs for the app

These are proposals for the app's Help (?) buttons and help states to link to. They're stable paths, so the app can hard-code them.

| Path | Opened from in the app |
|---|---|
| `/help` | Help ▸ Stewed Help |
| `/help/deleting-runtimes` | Delete confirmation, Help (?) button (SPEC §4.2) |
| `/help/simctl-errors` | `simctl` failure alert, Help (?) button (§4.4) |
| `/help/icloud` | Sign In to iCloud screen (§4.4) |
| `/help/xcode` | Xcode Is Required screen (§4.4) and Settings ▸ Xcode |
| `/help/release-data` | Offline banner / "Release data unavailable" in the sidebar and inspector (§4.4) |
| `/help/runtime-status` | Inspector status, info bar. `#cant-delete` covers Bundled with Xcode and Legacy |
| `/help/simulators` | Simulators screen |
| `/help/install` | Install, Homebrew, Sparkle and the beta channel |
| `/help/keyboard-shortcuts` | Reference (SPEC §5) |
| `/help/copy-and-export` | ⌘C, Export List… and drag out |

Only `/help` and `/help/deleting-runtimes` are designed. The other articles use the same article template.

## Pre-release treatment

The site has a single release state, like AtLeast's `PRIMARY_CTA` in `src/config.ts`. It's one value that every CTA reads: `RELEASE_STATE = 'soon' | 'beta' | 'stable'`.

- **`soon`** (now: the repo is private and `RELEASES_ENABLED` is false). A "Coming soon to the Mac" chip and a disabled "Not available yet" button sit next to "Follow BrightDigit for news". The nav hides Download and GitHub, because the GitHub links would 404 while the repo is private. There's no email capture, because the site has no backend and the privacy page promises no tracking.
- **`beta`** (betas ship, no stable yet). A month.bar-style launch banner reads "Stewed is in public beta. Download 1.0.0 beta 4 →". The primary button is **Download the Beta** ("Pre-release"). The brew box is replaced by a note: Homebrew arrives with 1.0, and to get each new beta you turn on Stewed ▸ Settings… ▸ Include beta updates. That setting is off by default (SPEC §4.5), so without the note a beta user would silently stop getting betas. The nav CTA reads "Get the Beta".
- **`stable`**: Download for Mac (version + Free), brew command with Copy, then "Latest beta: … · All releases on GitHub" as secondary links.

**Recommendation:** derive the state at build time instead of editing it by hand. The release lane's step 9 ("update the website download link", SPEC §10.2) writes `src/data/releases.json` (latest stable tag, latest beta tag, DMG URLs, dates and notes) into this repo. No stable means `beta`, and no release at all means `soon`. The same file feeds `/releases` and `/appcast.xml`, so the website, appcast and release notes can't drift apart. This also suits the appcast-host decision (SPEC §7): this site hosts `/appcast.xml`, and beta items carry `<sparkle:channel>beta</sparkle:channel>`.

## Design decisions

### Palette (from `Resources/AppIcon.icon/icon.json`)

| Token | Light | Dark | Source / use |
|---|---|---|---|
| `--accent` (buttons) | `#C8372D` | `#C8372D` | pot-body. White text is 5.2:1 |
| `--accent-text` (links, eyebrows) | `#C8372D` | `#DA4B3E` | pot-body / lid-dome, the app's light and dark AccentColor. 5.2:1 on white, 4.7:1 on `#0B0D12` |
| `--rim` | `#8F211B` | | lid-rim, used in the button shadow and the swatches |
| `--bp-1` → `--bp-2` | `#2468B8` → `#164784` | `#1B4F8F` → `#0F335F` | icon background gradient. The "How Stewed decides" section, and secondary links in dark mode (`#8AB6EE`) |
| `--paper` | `#EAF2FF` | | icon guide and dimension lines, used for the grid lines on blue |
| `--leaf` | `#74BF4F` | | leaf. Reserved, currently unused |
| Background | `#FFFFFF` / alt `#F5F5F7` | `#0B0D12` / alt `#12151C` | The dark background is blue-black, to sit with the blueprint |
| Text / muted | `#1D1D1F` / `#6E6E73` | `#F5F5F7` / `#98989D` | Apple-like neutrals, all AA |
| Status dots | orange `#FF9500`, grey `#8E8E93`, green `#28A745` | `#FF9F0A`, `#8E8E93`, `#30D158` | Match the app's status dots (SPEC §4.6) |

Red is the brand colour, as the maintainer chose for the app. The site never uses red to mean "danger", except in the delete-sheet screenshots.

### Type

- System stack (`-apple-system`, SF Pro), with SF Mono for builds, commands and tags. No web fonts.
- The scale maps onto Tailwind: 14 (`text-sm`), 16/17 body (`text-base`, or `text-[17px]`), 20 lede (`text-xl`), 24 (`text-2xl`), 30 (`text-3xl`), 40/48 section and page titles (`text-4xl`/`text-5xl`), 76 hero (`text-7xl`, 48 on mobile).
- Headings use `font-bold` with `tracking-tight` (−0.025em). Body tracking is −0.011em, as on Apple's pages.

### Grid and spacing

- Container: `max-w-6xl` (1152) with `px-6`, or `px-4` on mobile. Prose: `max-w-3xl` (768). The help article uses 232 / fluid / 200 columns with `gap-14`.
- Sections: `py-24`, or `py-16` on mobile. The 4px base matches Tailwind's spacing scale.
- **Blueprint grid:** 32px minor and 160px major lines in `--grid`, faded with a mask. It appears in the hero, page headers, requirements and the 404, and at full strength on the blue "How Stewed decides" section. It echoes the icon's paper layer.

### Components

- **Nav** (AtLeast `Nav` + month.bar header): 30px icon + name, then Help, Releases, Press, Support and GitHub, and a pill Download CTA. Sticky with blur. Below 820px the links collapse into a `<details>` menu button, which needs no JS (AtLeast's CSP note).
- **Footer** (AtLeast `Footer`, centred): icon, "Stewed is developed by [BrightDigit logo]" (the logo SVG is copied verbatim from AtLeast's `BrightDigitLogo`; AtLeast's hover colour is `#f9ed32`), a link row, then © 2026 BrightDigit, the MIT License and an Apple trademark line.
- **Breadcrumb + content layout** (month.bar `ContentLayout`), used for privacy, support and terms.
- **Launch banner** (month.bar `LaunchBanner`), shown only in the beta state, in blueprint blue rather than month.bar's green.
- **Feature row** (AtLeast `FeatureRow`): text beside a screenshot, alternating sides.
- **Press kit** sections follow month.bar's `press.astro`: fact sheet, descriptions, key features, icon, screenshots, brand colours, about the developer and contact.
- **404** follows month.bar's pattern, with a blueprint dimension line.
- **Copy button** on every shell command (brew, `xcodebuild -downloadPlatform`). Commands are in SF Mono, with `$` prompts that aren't selectable.
- The **"Opens from the app" (?) marker** on help cards and articles shows which pages the app links to.
- Copy style: plain short sentences, curly quotes, `…`, `▸` for menu paths, and `<kbd>` glyphs (⌘ ⌥ ⇧ ⌫).

### Screenshots

- `assets/screenshots/runtimes-{light,dark}.png` and `delete-{light,dark}.png` are **re-rendered at 2x from the fixed `.dc.html` sources** in the Stewed repo (`DarkMain.dc.html`, `DarkSheet.dc.html`, with the `{{ theme }}` placeholder filled in). The exported PNGs `01`, `03`, `09` and `10` are stale: the old info-bar text, and a "Don't ask again" checkbox with Delete as the default button. Putting those on the site would contradict SPEC §4.2.
- `02-simulators-context-menu.png` is copied as is. It has no dark version, so it stays light in dark mode.
- `assets/app-icon.svg` is a **placeholder**: a flat composite of the icon.json layers (light appearance) in a superellipse mask. It has no glass, specular or shadow, and the pot-body opacity is raised from 0.65 to 0.88 to stand in for glass translucency. Replace it with an Icon Composer export (PNG/WebP at 512 and 1024, plus dark, clear and tinted variants for the press kit).
- All app screenshots still show the old cube placeholder icon in alerts and full-window states.

## Reused from the reference sites

- **atleast.app:** the `PRIMARY_CTA` single-source CTA switch (here `RELEASE_STATE`), the Nav (sticky blur, `<details>` mobile menu), the centred Footer with "developed by" + BrightDigit logo, FeatureRow, and the page set (privacy, support, terms, press).
- **month.bar:** Hero order (icon → name → subtitle → description → CTA → screenshot), Apple-grey neutrals and system font stack, `ContentLayout` breadcrumb, `LaunchBanner`, press kit sections and swatches, and 404.
- **Different on purpose:** the primary CTA is a Developer ID DMG plus a brew command, not an App Store badge. The palette comes from Stewed's icon. There's no Plausible, because the brief asks for no tracking (see open questions).

## Open questions for the maintainer

1. **Homebrew tap name.** The site shows `brightdigit/tap/stewed` (that is, `brightdigit/homebrew-tap`). SPEC §7 leaves it open.
2. **Appcast host.** These designs assume this site hosts `/appcast.xml` (SPEC §7's preferred option) and that CI writes `src/data/releases.json`. Confirm, since it unblocks §8 step 8.
3. **Email addresses.** `support@stewed.app` and `press@stewed.app` are assumed (AtLeast uses `support@atleast.app`). Do they exist, or should support be GitHub Issues only?
4. **Analytics.** AtLeast and month.bar use cookieless Plausible. The privacy page here says "no analytics on this site". Keep it that way, or add Plausible and update the policy?
5. **Sparkle system profiling.** The privacy page says Stewed doesn't send a system profile. This assumes `SUEnableSystemProfiling` stays off. Please confirm.
6. **Delete-sheet simulator count.** The re-rendered sheet says "Also delete the 5 simulators" for betas whose finals are installed. Under the 2026-10-29 decision (`.claude/memory/delete-plan-decisions.md`), shared simulators are kept, so N is usually 0 there. The help article follows the decision. The mockup source (`DarkSheet.dc.html`) and SPEC §4.2's success message need updating, and then the screenshot needs re-rendering.
7. **Terms of use.** A plain-language draft based on MIT. Needs your review, or a lawyer's. Is a name and icon trademark note wanted?
8. **Coming-soon CTA.** "Follow BrightDigit for news" links to brightdigit.com. Is there a better destination (newsletter, Mastodon, the GitHub repo once public)?
9. **DMG asset naming** for the stable link: `Stewed-<version>.dmg` from GitHub Releases is assumed. Alternatively the site could link `releases/latest/download/Stewed.dmg`, but `latest` skips pre-releases, which is fine for stable only.
10. **Search on `/help`.** Shown as a field. Pagefind (static, no backend) would fit Astro on GitHub Pages. Or drop it while there are about ten articles.

## Assumptions

- Versions and dates are samples: stable 1.0.0 (build 12), betas up to 1.1.0 beta 1 (build 14), and 1.0.0 beta 4 for the beta-only state. Release-note text is invented, and only describes v1 scope.
- Download links point at GitHub Release assets. The site never hosts the binaries.
- Simulator data is deleted with its simulator. Runtimes are re-downloaded through Xcode ▸ Settings ▸ Components, or `xcodebuild -downloadPlatform <platform>`.
- "Stewed never writes to your iCloud" and "doesn't ask for your name or email" describe v1 behaviour (read-only public DB queries plus the `accountStatus` check). Revisit if per-user features arrive (SPEC §2).
- The trademark line and "not affiliated with Apple" are standard additions, not from the SPEC.

## Regenerating

The generator lives outside the repo, in `/tmp/claude-0/stewed-design/` (`build.js` + one module per page, with `common.js` holding the tokens, nav and footer). Run `node build.js [name-filter]`. It writes the HTML here and renders the PNGs with Playwright. `shots.js` re-renders the app screenshots from the Stewed `.dc.html` sources, and `icon.py` rebuilds `app-icon.svg` from icon.json.
