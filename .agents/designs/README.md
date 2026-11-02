# stewed.app designs: System Blueprint

> Made on 2026-11-02 for issue #19. This is the round-2 **A1 System Blueprint** direction as a hybrid, with every change in the independent review (`design-explorations` branch, `.agents/designs/explorations/round-2/REVIEW.md`) applied. Leo approved it on 2026-11-02. The previous designs are in `v1-original/`.
>
> Where a design disagrees with `.agents/WEBSITE.md`, the spec wins.

Each screen is one standalone HTML file with inline CSS and no scripts. The only images are local files in `assets/`, and no page makes an external request. Each PNG is a Playwright render of its HTML.

Every page is in the **beta** state with the sample data from `src/data/releases.json` (1.0.0 beta 2, build 9) and `REPO_PUBLIC = false`, so there are no GitHub links. The copy is the copy of the built site on `8-qa`. In a real build, every version, date and download URL comes from `releases.json` (WEBSITE.md §6, §7).

## Screens

PNG names are `{screen}-{viewport}[-dark].png`. Desktop renders are 1×, and 390 renders are 2×. “Full” means a full-page screenshot, and “fold” means only the first screen.

| HTML | URL | PNGs |
|---|---|---|
| `01-home.html` | `/` | `01-home-1440` (full), `01-home-1440x900` (fold), `01-home-1280x800` (fold), `01-home-390` (full), each also `-dark` |
| `04-help.html` | `/help` | `04-help-1440`, `04-help-390`, each also `-dark` |
| `05-help-article.html` | `/help/deleting-runtimes` | `05-help-article-1440`, `05-help-article-390`, each also `-dark` |
| `06-releases.html` | `/releases` | `06-releases-1440`, `06-releases-390`, each also `-dark` |
| `07-privacy.html` | `/privacy` | `07-privacy-1440`, `07-privacy-390`, each also `-dark` |
| `08-support.html` | `/support` | `08-support-1440`, `08-support-390`, each also `-dark` |
| `09-terms.html` | `/terms` | `09-terms-1440`, `09-terms-390`, each also `-dark` |
| `10-press.html` | `/press` | `10-press-1440`, `10-press-390`, each also `-dark` |
| `11-404.html` | `/404` | `11-404-1440`, `11-404-390`, each also `-dark` |

There’s no new design for `/releases/{tag}`. It stays a plain system-font page with no blueprint and no bands (WEBSITE.md §14.2). The other help articles use the `05` template, and the released and coming-soon states change only the CTA block (WEBSITE.md §7.3).

## Measured fold (home)

The positions are in CSS px from the top of the page, measured in Chromium with the render-only fonts:

| Viewport | CTA bottom | Screenshot top | Target |
|---|---|---|---|
| 1440×900 | **637** | **749** | CTA ≤ 640, screenshot ≤ 760 |
| 1280×800 | **637** (fully visible) | 749 (title bar visible) | CTA fully visible |
| 390×844 | 652 | 902 | CTA visible |

The “CTA” is the Download the Beta button, and the “screenshot” is the runtimes window image (the pins sit just above it). SF Pro is narrower than Inter, so on a Mac the lines are slightly shorter and the numbers are equal or smaller. No page scrolls horizontally at 1440, 390 or 320 px.

The measured stack at 1440×900: nav 0–53, banner 53–93, drawing 117–277, “Stewed” 281–311, h1 317–452 (two lines), lede 466–550 (three lines), CTA row 574–637, requirements 655–676, secondary line 682–701, pins from 709, screenshot 749. If you add anything above the CTA, take the same height out somewhere else.

## Direction in one paragraph

The page is the icon’s blueprint, set with Apple’s type discipline. Blue appears at three moments on the home page: the **hero**, **How Stewed decides** and the **closing CTA**. Every other page has a short blue header band, except the 404, which is all band, and the help article, which is all paper. Everything else is **paper**: the page background with a faint grid. The **sticky nav** is the only translucent, blurred surface. Panels on blue are solid translucent fills. There are **no web fonts**, no fake window chrome, no console, no code snippet and no glass.

## Palette and tokens

All values are in `:root` of every mockup. WEBSITE.md §5.1 holds the normative table. New or changed values from v1 are marked ●.

### Brand

| Token | Light | Dark | Use |
|---|---|---|---|
| `--accent` | `#C8372D` | `#C8372D` | Buttons and the nav pill (white text 5.2:1), the “beta” tab, the Required badge |
| `--accent-text` | `#C8372D` | ● `#E05A4C` | Links and eyebrows on paper. The dark value was `#DA4B3E`, which is only 4.19:1 on `--surface`. `#E05A4C` is 4.76 on `--surface`, 4.99 on `--bg-alt` and 5.31 on `--bg` |
| `--rim` | `#8F211B` | `#8F211B` | The button and “beta”-tab shadow, and swatches |

### Blueprint bands

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bp-1` → `--bp-2` | `#2468B8` → `#164784` | ● `#163F78` → `#0B2448` | Band gradient, top to bottom. Dark is a deeper “night print” than v1’s `#1B4F8F` → `#0F335F` |
| ● `--bp-deep` | `#123A6E` | `#081B38` | Launch banner |
| ● `--on-bp` | `#FFFFFF` | `#FFFFFF` | Headings, ledes and strong text on blue (5.6:1 on `#2468B8`) |
| ● `--on-bp-2` | `#EAF2FF` | `#C9DAF2` | Body text on blue (4.98:1 at the lightest point; 7.3–10.9 in dark) |
| ● `--bp-line` / `--bp-line-soft` | `#EAF2FF` at 50% / 24% | `rgb(150 190 240)` at 42% / 20% | Drawing lines, card borders on blue |
| ● `--bp-grid-minor` / `--bp-grid-major` | `#EAF2FF` at 6.5% / 14% | `rgb(140 180 235)` at 6% / 12% | The full-strength grid on blue |
| ● `--bp-panel` / `--bp-panel-2` | `rgb(6 22 50)` at 30% / 46% | black at 24% / 38% | Solid translucent card fills on blue. **No `backdrop-filter`** |
| ● `--nav-bg` | `rgb(22 71 132 / .86)` | `rgb(11 36 72 / .80)` | The nav bar, with `saturate(180%) blur(20px)`. At 86% the `#EAF2FF` links stay ≥ 4.5:1 even over white paper |
| ● `--bp-dot-*` | orange `#FF9F0A`, grey `#C3CCD8`, accent `#6CB8FF` | same | Status dots on blue (the app colours, lifted so they read on blue) |

### Paper

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` / `--bg-alt` | `#FFFFFF` / `#F5F5F7` | `#0B0D12` / `#12151C` | Page, and the footer and image plates |
| `--surface` | `#FFFFFF` | `#171A21` | Cards on paper |
| `--text` / `--text-2` / `--muted` | `#1D1D1F` / `#424245` / `#6E6E73` | `#F5F5F7` / `#D1D1D6` / `#98989D` | Headings / body / captions (all ≥ 4.66:1 on every paper surface) |
| `--border` / `--border-soft` | `#D2D2D7` / `#E5E5EA` | `#2C2F36` / `#232730` | Hairlines |
| ● `--grid` / `--grid-major` | `rgb(36 104 184)` at 5.5% / 10% | `rgb(138 182 238)` at 4.5% / 8.5% | The faint paper grid |
| ● `--tint` / `--tint-text` | `rgb(36 104 184 / .09)` / `#1D5DA6` | `rgb(138 182 238 / .14)` / `#8AB6EE` | Glyph squircles, the OpensFrom badge, the Beta badge, selected sidebar row (5.9:1 / 6.1:1) |
| `--bp-link` | `#2468B8` | `#8AB6EE` | Tick marks in feature lists, the Note aside |
| Status dots | `#FF9500`, `#8E8E93`, `#28A745`, `#007AFF` | `#FF9F0A`, `#8E8E93`, `#30D158`, `#0A84FF` | Unchanged |

Red is still the brand colour and never means danger on the site. The only red “Delete” is inside the app screenshots.

## Type

System fonts only, with 0 bytes of web fonts:

```css
--font-display: -apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, "Helvetica Neue", sans-serif;
--font-text:    -apple-system, BlinkMacSystemFont, "SF Pro Text",    system-ui, "Helvetica Neue", sans-serif;
--font-mono:    ui-monospace, "SF Mono", SFMono-Regular, Menlo, monospace;
```

| Role | Desktop | Mobile (≤ 820) | Weight and tracking |
|---|---|---|---|
| Hero h1 | 64 / 1.05 | 40 / 1.08 | Display 700, −0.015em |
| Closing h2 | 64 | 38 | Display 700, −0.015em |
| Page h1 (bands) | 56 (help, releases, press, 404), 48 (privacy, terms, support), 44 (article) | 32–36 | Display 700, −0.012em |
| Section h2 | 48 / 1.08 | 32 | Display 600, −0.005em |
| Card h3 | 24 (detail), 19 (rule, topic), 17 (help card) | same | Display 600 |
| Eyebrow | 21 | 17 | Display 600, +0.004em; `--accent-text` on paper, `--on-bp-2` on blue |
| Lede | 21 / 1.33–1.43 | 18 | Text 400, +0.011em |
| Body | 17 / 1.47 (prose 1.6) | 16 | Text 400, **−0.022em** (Apple’s body tracking) |
| Small | 13–15 | same | Text, −0.01em |
| Drawing labels | 10.5–11, uppercase, +0.06em | same | Mono |

## Layout and grid

- **Container:** 1180 px with 40 px gutters, and 16 px gutters at 820 px and below. Prose is 768 px (`max-w-3xl`).
- **Sections:** 104 px vertical padding on the home page, 64 px on mobile. Content-page header bands are about 44 px top and bottom (about 240 px tall with the title).
- **Blueprint grid:** 32 px minor and 160 px major lines.
  - **Full strength on blue bands**, edge to edge, with no mask.
  - **Faint on paper** (`.paper.grid`), faded at the top and bottom 96 px with a mask. It’s used on the home paper sections, the help index body and the press body.
  - It’s **left off behind long reading**: the help-article body, privacy, terms, support and the releases list. On the help article it sits only behind the title block.
- **Breakpoints:** 1100 (the delete sheet tucks in; the Quick Help card drops under the section head), 1024 (help and releases go to one column; the TOC and sidebar become `<details>`), 820 (mobile nav, one column everywhere) and 480 (menu paths may wrap).

## Components

| Component | Where | Notes |
|---|---|---|
| **Nav** | Every page | 30 px icon + “Stewed” (21/600), Help · Releases · Press · Support (+ GitHub when `REPO_PUBLIC`), then the red pill CTA. Translucent blue with blur, and it’s the **only** `backdrop-filter`. Below 820 px it becomes a `<details>` Menu. `aria-current="page"` is bold and white |
| **LaunchBanner** | Beta state | `<aside aria-label="Launch">` under the nav on `--bp-deep` |
| **Hero** | Home | Blue band, centred: **HeroDrawing** → “Stewed” (21/600) → h1 with a red **beta** tab (`<em>`, `--accent`, `--rim` shadow) → lede → DownloadCta + beta note → requirements line with check glyphs → secondary line |
| **HeroDrawing** | Home hero | `assets/hero-drawing.svg`: 280 × 160 guides in `currentColor` (one construction circle, centre guides, the icon outline, and 1024 pt dimension lines) with the **128 px** icon at (76, 8). `aria-hidden`. At 820 px and below it’s scaled to 78% |
| **Screenshot + pins** | Home hero | Runtimes window (light/dark `<picture>`), corner marks, an `aria-hidden` “Fig. 1” label. **Pins sit above the frame’s top edge** and drop a 1 px hairline leader to a small dot on the target, so nothing covers the UI. The legend is an `<ol>` in three columns (one on mobile). The delete sheet overlaps the bottom-right on desktop only |
| **DetailCard** | How Stewed decides | Solid `--bp-panel` card: platform h3 + case caption, rows (checkbox with “Selected”/“Not selected” text, name + Beta pill, StatusDot + label, build in mono), a footer sentence. Superseded rows get a red tint and outline |
| **Rules** | How Stewed decides | An `<ol>` of four cards with circled numerals |
| **StatusLegend** (from A2) | How Stewed decides, under the rules | Every status in the app’s first-match order: dot + **label** + “· superseded”, “· kept, …” or “· can’t be deleted” in words. Two columns that read down (`grid-auto-flow: column`), one on mobile |
| **QuickHelp** (from A2) | How Stewed decides (right of the heading); help articles (“In short”) | A card with a “QUICK HELP” label, the term in SF Mono (“Superseded”), a one-sentence definition, and “See also” |
| **ShortcutLine** | How Stewed decides | “Select Superseded Betas ⌥⌘B selects exactly the superseded ones. You still confirm every delete.” + “How statuses work ›” |
| **FeatureRow + Plate** | Features | Copy beside an image plate. The delete sheet sits on a small blue grid plate; app screenshots sit on a `--bg-alt` plate. A small mono “Fig.” label is `aria-hidden` |
| **TopicCard** (A2’s DocC topic cards) | Features, help index | Glyph in a 40 px `--tint` squircle, h3, one line |
| **IdentityList** (from A2) | Requirements | A `<dl>` row: Version, Channel, Price, License, Signing, Updates. Version and channel come from the derived release state |
| **PackageCard** | Open source | Mono package name + one line, linking to the public repo. Followed by one honest line: “Stewed deletes runtimes with Xcode’s own `xcrun simctl runtime delete`.” |
| **ClosingCta** | Home | Blue band with one `radial-gradient` glow behind the 112 px icon (no glass), 64 px h2, DownloadCta |
| **Footer** | Every page | On `--bg-alt`: icon, “developed by” + BrightDigit logo, link row, © line, Apple trademark line, and one `aria-hidden` drawing line (“DWG. STW-001 · {page}”) |
| **PageHeaderBand** (ContentLayout) | Privacy, terms, support, help index, releases, press | A short blue band: breadcrumb, h1, lede, optional “Last updated” |
| **SourceList** (HelpLayout sidebar) | Help article | Group labels as `<p>` (11.5/600 muted), rows as 14 px links, and the current row as a `--tint` capsule. Under 1024 px it’s a closed “All help topics” `<details>` |
| **DocC asides** | Help article | “Note” (blue rule), “Important” (orange rule), “Tip” (green rule). There’s a hairline border, a 4 px left rule and the **word** label, so it’s never colour alone |
| **Steps** | Help article | Numbered list with `--tint` numerals |
| **CommandBox** | Help article | Unchanged: `$` not selectable, a focusable scrolling `<code>`, Copy |
| **OpensFromBadge** | Help index, article | A `--tint` capsule: (?) glyph + “Opens from …” |
| **Segmented control** | Releases band | White on blue, with the selected segment in `--bp-2` |
| **ReleaseEntry** | Releases | A left rail (date, then the tag in mono) and the content: “Stewed 1.0.0 beta 2 (9)” + Beta / Latest text badges, NEW / IMPROVED / FIXED small-caps labels, and DMG and Zip capsule buttons with sizes |
| **DimensionDrawing** | Press header | The icon at 256 px with 1024 pt dimension lines and a construction circle. It scales with the viewport (`aspect-ratio`) |
| **Swatch**, **FactSheet**, **CopyButton** | Press | Cards on paper |

## Page treatments

- **Home:** banner → nav → hero (blue) → How Stewed decides (blue) → Features (paper + grid) → Requirements (paper + grid) → Open source (paper + grid) → closing CTA (blue) → footer.
- **Help index:** a blue header band (breadcrumb, “Stewed Help”, lede, and a **Popular** row of white capsules). Then on paper with the grid: topic chips, a key line for the OpensFrom badge, and topic groups as three-column TopicCard grids with OpensFrom badges. It ends with “Can’t find an answer? Visit Support.” There’s no search field.
- **Help article:** all paper. The faint grid sits only behind the title block (breadcrumb, h1, lede, OpensFrom + Updated). It uses the HelpLayout columns (232 / fluid / 200) with a SourceList, a Quick Help “In short” card, DocC asides, steps, a `<dl>` of terms, the N = 0 delete sheet on a blue plate, a status-bar figure, CommandBox, Related cards, and an “On this page” rail with the current item marked. There are no traffic lights, tabs or toolbars.
- **Releases:** a blue header band with the segmented control. The list is on plain paper, with a sidebar of paper cards: Getting updates, Leaving the beta, and Homebrew in the released state only.
- **Privacy, terms, support:** ContentLayout, with a short blue header band and plain paper prose (768 px). Privacy keeps its three summary cards and the services table. Support has a contact card, the FAQ `<details>` (the first three open) and a “Browse Help” card.
- **Press:** a blue header band with the **DimensionDrawing** on the right. On paper with the grid come the fact sheet, descriptions with Copy, key features, the app icon (downloads plus the six appearances), screenshots, swatches, and About and Contact.
- **404:** one full blue band with a small dashed drawing and a dimension line, “404 / page not found”, the h1, and two buttons.

## Assets

| File | What |
|---|---|
| `assets/icons/AppIcon-{Default,Dark,ClearLight,ClearDark,TintedLight,TintedDark}-1024.png` | The real Icon Composer exports (the iOS-style 1024 px exports from Leo’s zip). Use them for favicons, the apple-touch icon, the OG image and the press kit |
| `assets/icons/AppIcon-{Default,Dark}-{256,512}.png`, `…-{ClearLight,ClearDark,TintedLight,TintedDark}-256.png` | Downscales used by the mockups |
| `assets/hero-drawing.svg` | The hero construction drawing, guides only, in `currentColor` |
| `assets/og-image.png` | 1200 × 630 Open Graph image (no version, so it never goes stale) |
| `assets/screenshots/delete-n0-{light,dark}.png` | The delete sheet **without** the simulators checkbox, re-rendered at 2× from brightdigit/Stewed `docs/design/source/DarkSheet.dc.html` with the real icon. See below |
| `assets/screenshots/runtimes-{light,dark}.png`, `02-simulators-context-menu.png` | Unchanged from v1 |
| `assets/screenshots/delete-{light,dark}.png`, `assets/app-icon.svg` | v1 only (they show “5 simulators” and the placeholder icon). Don’t use them on the site |

### The delete sheet follows the shared-simulator rule

The hero, the delete FeatureRow, the help article and the press screenshot all use `delete-n0-*`. The example deletes iOS 27.0 Beta 5 and watchOS 27.0 Beta 5, whose finals are installed. Under the app’s 2026-10-29 decision (brightdigit/Stewed memory `delete-plan-decisions.md` and `shared-runtime-identifier.md`), a beta shares its simulators with its installed final. So N = 0, and the app hides the checkbox. The booted-simulator warning stays, because shutdown ignores the checkbox and shuts down every booted simulator on that runtime identifier. The image no longer claims “5 simulators”. The app’s own mockup source still needs the same fix, which the real-assets issue tracks.

## Not taken, on purpose

- From A2: the Xcode window chrome (traffic lights, toolbar, navigator, tabs, jump bar, inspector, scheme pill), the debug-area console, and the `Superseded.swift` snippet.
- From A3: the glass surfaces, night bands, gradient type and the capsule nav.
- `backdrop-filter` anywhere except the nav.
- Drawing labels that carry information. There are five on the home page (1024 pt, Fig. 1–3 and the footer DWG line), and all are `aria-hidden`.
- The “Build it yourself” block.

## Known gaps for the build

- **No `simulators-dark` screenshot** exists, so the Simulators image stays light in dark mode. Add it to the real-assets issue.
- At 390 px the runtimes window is a small thumbnail. That’s acceptable for now. A cropped mobile screenshot could come with the real assets.
- `--accent-text` dark is now `#E05A4C`. That resolves the open contrast item in memory `a11y-gotchas.md`. Leo should confirm it in the PR.

## Rendering notes (render-only fonts)

The Linux renderer has no SF fonts, and Chromium there maps `-apple-system` to plain Inter. Each mockup therefore has a block marked **`RENDER-ONLY: delete this block for production`**, as in round 2. It holds `@font-face` aliases to locally installed Inter, Inter Display and JetBrains Mono (`local()`, nothing downloaded), put first in the three font tokens. The production stacks are the `:root` tokens below that block.

The generator (Node + Playwright, one module per page) and its measuring and axe scripts lived outside the repo, in the session scratchpad. They aren’t needed to build: the HTML files are the source. Every page passed axe (WCAG 2.2 AA + best practices) in light and dark at 1440 and 390, with 0 external requests and no horizontal overflow at 1440, 390 or 320.
