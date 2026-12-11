# stewed.app — Website Spec

> Owner: Leo Dion / BrightDigit · Spec date: 2026-10-31, visual direction revised 2026-11-02 (issue #19, System Blueprint) · Status: ready to build.
> Integration branch: `v0.26.1101`. Designs: `.agents/designs/`. App spec: `docs/SPEC.md` in [brightdigit/Stewed](https://github.com/brightdigit/Stewed) (“the app SPEC”).

How to read this spec:

- **Requirements** say what must be true and why. They’re binding. Anything written as “must”, “never” or “always” is a requirement.
- **Mechanisms** say one way to meet them. They’re marked *(non-normative)*. Use them unless a simpler approach still meets every requirement, and then update this file in the same PR.
- **Where a design PNG/HTML disagrees with this spec, this spec wins.** §5.6 lists the known differences.
- **Where this spec disagrees with the app SPEC about the app, the app SPEC wins.** Open an issue here and fix the page.

---

## 1. Overview

### 1.1 What the site is for

Stewed is a free, MIT-licensed Mac app (macOS 27+) that lists simulator runtimes and simulators and safely deletes old beta runtimes. It ships outside the Mac App Store, signed with Developer ID and notarized, and updates with Sparkle.

The site has four jobs, in priority order:

1. **Update feed.** Serve `/appcast.xml`, which every shipped build of Stewed checks for updates (Sparkle `SUFeedURL = https://stewed.app/appcast.xml`). A broken feed strands users on old builds, so this is the most important page on the site.
2. **Help the app links to.** Serve the `/help/…` pages that the app’s Help (?) buttons and help states open (§9.1). They must never 404.
3. **Download.** Explain what Stewed does and get people to the right build (beta or stable) and, for stable, to Homebrew.
4. **Trust.** Privacy, terms, support and a press kit.

### 1.2 Audience

Apple-platform developers who run Xcode betas and are short on disk space. They know what a simulator is, read release notes, and distrust tools that delete things. Copy is plain, exact and calm. It explains the rules Stewed uses rather than asking for trust.

What they actually complain about, in their own words, is in `.agents/research/pain-points.md` (2026-11-24, 37 sources, mostly Apple Developer Forums): “System Data” growing by tens of GB, runtimes piling up because Xcode doesn’t prune them, not knowing what’s safe to delete, deleted runtimes coming back after a restart, and orphaned runtimes that SIP protects. Use their vocabulary (“System Data”, “safe to delete”, “reclaim space”), but only promise what the app SPEC does: Stewed doesn’t fix runtimes that come back, and can’t see or remove runtimes `simctl` doesn’t list.

### 1.3 Launch state

The site launches in the **beta** state: betas exist and no stable release does yet (§7). The coming-soon state stays supported but isn’t expected at launch.

### 1.4 Monetization

Stewed is free and MIT-licensed, with no paid tier. Keep “Price Free” everywhere it already appears: the identity list, the press fact sheet (§15), the JSON-LD offer (`"price": "0"`, §17), and “Free · Open source” under the download buttons. Never add pricing, licence keys, purchase or Pro wording, or anything that implies a paid version.

Planned for the site:

- **GitHub Sponsors ([#39](https://github.com/brightdigit/stewed.app/issues/39)):** blocked until `brightdigit/Stewed` is public and BrightDigit has a Sponsors profile. Add a `SPONSORS_URL` value to `src/config.ts` and show the link only when it’s set, with plain wording along the lines of “If it saves you time, you can sponsor its development on GitHub.” Never imply perks, and don’t nag.
- **Cross-promotion ([#40](https://github.com/brightdigit/stewed.app/issues/40)):** Stewed’s value to BrightDigit is mostly indirect, reaching Apple developers who might follow BrightDigit, listen to the EmpowerApps Show, hire BrightDigit, or use its other apps. The site’s one email form, **Join the Waitlist** (§7.3), already adds sign-ups to BrightDigit’s Buttondown newsletter, tagged `stewed` and `stewed-beta-261210` ([#41](https://github.com/brightdigit/stewed.app/issues/41)). There is no separate newsletter form. A “More from BrightDigit” block (for example Bushel) is still an option. Outbound links only.

On the app side ([brightdigit/Stewed#199](https://github.com/brightdigit/Stewed/issues/199)): a plain Sponsors link in the About window and a `FUNDING.yml` file. No prompts, badges or counters, and sponsoring never unlocks anything.

Still to decide: whether the Sponsors profile is the `brightdigit` org or personal; which apps to promote, and where they go on the page.

---

## 2. Domain, email and company

| Item | Value |
|---|---|
| Domain | `https://stewed.app` (apex). `www.stewed.app` redirects to it (GitHub Pages does this when both DNS records exist) |
| Hosting | GitHub Pages, from this repo’s GitHub Actions workflow. `public/CNAME` contains `stewed.app` |
| Support email | `support@stewed.app` |
| Press email | The same address. There’s no `press@` |
| Company | BrightDigit. Legal name **BrightDigit, LLC**, a Michigan company |
| Copyright | © 2026 BrightDigit |
| App repo | `https://github.com/brightdigit/Stewed` (stays private after go-live, for as long as possible; links gated by `REPO_PUBLIC`, §4) |
| Website repo | `https://github.com/brightdigit/stewed.app`. Public, with Pages on, from the first beta (needed for Pages on GitHub’s Free plan, for downloads from its Releases and for the `main` ruleset in §21) |
| Binaries | GitHub Release assets on **this repo**, one Release per build (pre-release for betas), staged as drafts by Stewed’s release CI (§21; decided 2026-11-26, app SPEC §10.1) |
| Homebrew | Tap repo `brightdigit/homebrew-tap`. Install: `brew install --cask brightdigit/tap/stewed`. Stable releases only |
| Appcast | `https://stewed.app/appcast.xml` |

---

## 3. Stack and configuration

### 3.1 Versions

Copy atleast.app’s setup (`/home/user/brightdigit/atleast.app`, or brightdigit/atleast.app):

| Tool | Version |
|---|---|
| Node | 24, pinned in `.mise.toml` (`[tools] node = "24"`) |
| Astro | `^7.3` (static output, the default) |
| Tailwind CSS | `^4.3` with `@tailwindcss/vite` `^4.3` (no `tailwind.config.*`; theme in CSS with `@theme`) |
| `@astrojs/sitemap` | `^3.7` |
| `@astrojs/mdx` | current major compatible with Astro 7 (help articles may need components) |
| `zod` | Astro’s bundled `astro/zod` (or `zod` `^4` if a direct dependency is needed for tests) |
| `vitest` | current major (unit tests) |
| `@lhci/cli` | `^0.16` (dev) |
| `archiver` | `^8` (dev; press-kit zip; ESM, `new ZipArchive(…)`) |
| `sharp` | `^0.35` (dev; favicons/OG from the icon) |
| `marked` | current major, only if needed to render release-note Markdown from JSON (§6.4) |

TypeScript strict: `tsconfig.json` extends `astro/tsconfigs/strict`. No UI framework (React, Vue…). Interactivity is HTML first; the only scripts are the copy buttons, the `/releases` filter and the home hero’s scroll walkthrough (`src/scripts/hero-sequence.ts`, §10.2), each small. Every one is progressive: without JS (or with `prefers-reduced-motion: reduce` for the walkthrough) the page is complete and static.

### 3.2 `astro.config.mjs`

```js
// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';

export default defineConfig({
  site: 'https://stewed.app',
  // Directory output: /help/icloud is dist/help/icloud/index.html. GitHub Pages answers
  // /help/icloud with a 301 to /help/icloud/, so the app's slash-less URLs keep working.
  build: { format: 'directory' },
  // Same reason as atleast.app: keep whitespace between inline elements in prose.
  compressHTML: true,
  integrations: [
    mdx(),
    sitemap({
      // Machine-readable and per-release notes pages aren't for search.
      filter: (page) => !page.includes('/releases/v') && !page.endsWith('/404'),
    }),
  ],
  vite: { plugins: [tailwindcss()] },
});
```

### 3.3 Make targets

`Makefile` is the front door, like atleast.app (`NPM := mise exec -- npm`):

| Target | Runs | Notes |
|---|---|---|
| `make install` | `npm ci` (`SHARP_IGNORE_GLOBAL_LIBVIPS=1`) | |
| `make dev` | `npm run dev` | |
| `make build` | `npm run build` → `astro check && astro build` | `prebuild` generates favicons and the press-kit zip. The build fails on type errors and on invalid `releases.json` or config |
| `make preview` | `npm run preview` | |
| `make test` | `npm test` → `vitest run` | |
| `make check-links` | `npm run check:links` | After `make build` |
| `make check-schema` | `npm run check:schema` | After `make build`: JSON-LD types, required fields and per-page types (`scripts/validate-schema.mjs`, rules in `scripts/lib/validate-schema.js`, unit-tested) |
| `make check-csp` | `npm run check:csp` | After `make build`: every page’s forms, scripts and styles are allowed by its CSP meta tag (`scripts/check-csp.js`, §17) |
| `make lighthouse` | `npm run lighthouse` → `lhci autorun` | After `make build` (mobile emulation) |
| `make lighthouse-desktop` | `npm run lighthouse:desktop` | After `make build` (desktop emulation) |

### 3.4 Repository layout

```
.agents/                         (real dir; .claude -> .agents)
  WEBSITE.md  agent-notes.md  memory/  designs/
AGENTS.md                        (real file; CLAUDE.md -> AGENTS.md)
.github/workflows/deploy.yml  .github/workflows/lighthouse.yml
.mise.toml  Makefile  package.json  package-lock.json  astro.config.mjs  tsconfig.json  lighthouserc.json
public/CNAME  public/robots.txt  public/favicon.svg  public/favicon-{16x16,32x32}.png  public/apple-touch-icon.png  public/og.png  public/press/…
scripts/check-links.js  scripts/validate-schema.mjs  scripts/generate-press-kit-zip.js  scripts/generate-favicons.js
scripts/lib/            (pure, unit-tested helpers, e.g. validate-schema.js)
src/config.ts
src/data/releases.json
src/lib/releases.ts  src/lib/releases.test.ts
src/lib/appcast.ts   src/lib/appcast.test.ts
src/content.config.ts
src/content/help/*.md(x)  src/content/legal/{privacy,terms}.md(x)
src/layouts/BaseLayout.astro  ContentLayout.astro  HelpLayout.astro  NotesLayout.astro
src/components/  Nav, Footer, BaseHead, Schema, LaunchBanner, DownloadCta, CommandBox, Kbd, StatusDot,
                 FeatureRow, HelpCard, OpensFromBadge, Breadcrumb, BlueprintGrid, BrightDigitLogo, Swatch,
                 HeroDrawing, QuickHelp, Aside, PageHeaderBand, DimensionDrawing,
                 AppIcon, Glyph, TopicCard, Screenshot
src/assets/app/ (hand copy of brightdigit/Stewed Marketing/Web/: app-icon/, screenshots/{light,dark}-mode/)  src/assets/hero-drawing.svg  src/assets/og-image.png
src/pages/index.astro  help/index.astro  help/[slug].astro  releases/index.astro  releases/[tag].astro
          appcast.xml.ts  privacy.astro  terms.astro  support.astro  press.astro  404.astro
src/styles/global.css
```

---

## 4. `src/config.ts`

Every switch and constant lives here, with a comment saying who changes it and when. Nothing else hard-codes these values.

```ts
export const APP_NAME = 'Stewed';
export const SITE_URL = 'https://stewed.app';
export const APP_REPO_URL = 'https://github.com/brightdigit/Stewed';
export const SITE_REPO_URL = 'https://github.com/brightdigit/stewed.app';
// Where the GitHub Releases (and their DMG/zip assets) live: this site's repo, not
// the app's (§2, decided 2026-11-26). Used for the "On GitHub" links.
export const RELEASES_REPO_URL = SITE_REPO_URL;

// Flip to true at go-live, when brightdigit/Stewed is public (maintainer issue).
// While false, every GitHub link (nav, footer, "Report an issue", "Suggest an edit",
// "All releases on GitHub", per-release "On GitHub") is omitted, and open-source copy
// reads "MIT licensed, source coming soon."
export const REPO_PUBLIC = false;

export const SUPPORT_EMAIL = 'support@stewed.app';   // also the press contact

export const COMPANY_NAME = 'BrightDigit';
export const COMPANY_LEGAL_NAME = 'BrightDigit, LLC';
export const COMPANY_URL = 'https://brightdigit.com';
export const COPYRIGHT_YEAR = '2026';
export const MIN_MACOS = '27';                       // display; appcast uses releases.json

export const HOMEBREW = {
  tap: 'brightdigit/homebrew-tap',
  install: 'brew install --cask brightdigit/tap/stewed',
  upgrade: 'brew upgrade --cask stewed',
  uninstall: 'brew uninstall --cask stewed',
} as const;

// The site's one email form, “Join the Waitlist” (§7.3): a plain HTML POST to
// BrightDigit's Buttondown newsletter, one hidden `tag` input per tag. The privacy
// page renders serviceName and tags from here (R11.7); the CSP allows action's origin.
export const BETA_SIGNUP = {
  action: 'https://buttondown.com/api/emails/embed-subscribe/brightdigit',
  tags: ['stewed', 'stewed-beta-261210'],
  serviceName: 'Buttondown',
  privacyUrl: 'https://buttondown.com/legal/privacy',
};

// Cookie-free Plausible website analytics. `provider` is the one switch: null removes
// the script, every tagged-event class and the CSP allowances. Never on Sparkle's
// notes pages. Changing it changes privacy.mdx in the same PR (R11.7).
export const ANALYTICS = {
  provider: 'plausible', // null | 'plausible'
  domain: 'stewed.app',
  scriptSrc: 'https://plausible.io/js/script.outbound-links.file-downloads.tagged-events.js',
  eventEndpoint: 'https://plausible.io/api/event',
};

// Hosts that serve the DMG/zip files: GitHub Release assets on brightdigit/stewed.app
// (§2). Asset URLs are github.com/…/releases/download/… and redirect to GitHub's asset
// hosts, so all three are listed. Every download URL in releases.json must use one of
// these hostnames, so the privacy page always names the real download host. The sample
// host goes when the sample data does (#26); the deploy job refuses it.
export const DOWNLOAD_HOSTS: ReadonlyArray<{
  name: string;            // shown on the privacy page, e.g. "GitHub"
  hostnames: string[];     // exact hostnames used in releases.json URLs
  privacyUrl: string | null;
}> = [
  {
    name: 'GitHub',
    hostnames: ['github.com', 'release-assets.githubusercontent.com', 'objects.githubusercontent.com'],
    privacyUrl: 'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement',
  },
  { name: 'Sample download host', hostnames: ['downloads.example.invalid'], privacyUrl: null },
];

// The app's hard-coded help URLs (§9.1). check-links fails if any is missing.
export const APP_HELP_URLS = [
  '/help', '/help/deleting-runtimes', '/help/simctl', '/help/simctl-errors', '/help/icloud', '/help/xcode',
  '/help/release-data', '/help/runtime-status', '/help/runtime-status#cant-delete',
  '/help/simulators', '/help/install', '/help/keyboard-shortcuts', '/help/copy-and-export',
] as const;
```

Requirements:

- **R4.1** The build fails if a release URL’s hostname isn’t in `DOWNLOAD_HOSTS` (§6.3).
- **R4.2** The deploy job fails if `DOWNLOAD_HOSTS` still contains `downloads.example.invalid` or `releases.json` has `"sample": true` (§20.3). Placeholders never reach `stewed.app`.
- **R4.3** `REPO_PUBLIC === false` means no rendered page links to `github.com/brightdigit/Stewed` or `github.com/brightdigit/stewed.app`. (Links to `github.com/brightdigit/SimulatorServices` and other public BrightDigit repos are fine.)
- There’s no hand-set release state. It’s derived from `releases.json` (§7).

---

## 5. Design system and layout

Build from the designs in `.agents/designs/` (see its `README.md` for the screen list, palette, type, grid, components and the measured fold). Use the HTML files for structure and copy and the PNGs for appearance. Use semantic HTML and Tailwind; don’t paste the mockups’ inline CSS, and drop their `RENDER-ONLY` font block. The previous designs are in `.agents/designs/v1-original/` for reference only.

The visual direction is the round-2 **A1 System Blueprint** hybrid, with every change in the design review applied (branch `design-explorations`, `.agents/designs/explorations/round-2/REVIEW.md`; approved 2026-11-02, issue #19).

Requirements:

- **R5.1 Blue is for moments.** On the home page, the blueprint blue band appears only in the hero, “How Stewed decides” and the closing CTA. Other pages may open with a short blue header band (§5.5 PageHeaderBand), and the 404 is one band. Everything else, including all long reading, sits on the paper background (`--color-bg`).
- **R5.2 Blur on the nav only.** The sticky nav is the only element with `backdrop-filter`. Panels on blue use solid translucent fills. With `prefers-reduced-transparency: reduce`, the nav is opaque.
- **R5.3 System fonts only.** No web fonts, no font files and no font requests.
- **R5.4 Nothing fake.** No imitation app or Xcode window chrome (traffic lights, toolbars, navigators, tabs, jump bars, inspectors, scheme pills), no simulated terminal or console output, no source-code snippets presented as Stewed’s, and no glass surfaces. App UI appears only as real screenshots. A CommandBox (a command to copy) is fine. If `simctl` output is ever shown, it must copy recorded output exactly, with Stewed’s interpretation outside it.
- **R5.5 Drawing labels are decoration.** Blueprint labels (“1024 pt”, “Fig. 1”, the footer drawing line) are `aria-hidden`, set in SF Mono at 12 px in sentence case (no uppercase or letter-spacing, like Xcode’s dimension labels), about five per page at most, and never carry information a reader needs, including the version.

### 5.1 Theme tokens

Light and dark follow `prefers-color-scheme` only. There’s no toggle. The values are normative. Define tokens as CSS variables in `src/styles/global.css` and expose them to Tailwind 4 with `@theme inline` *(mechanism non-normative)*.

**Brand**

| Token | Light | Dark | Use |
|---|---|---|---|
| `--color-accent` | `#C8372D` | `#C8372D` | Buttons, nav pill, the hero’s “beta” tab, Required badge (white text, 5.2:1) |
| `--color-accent-text` | `#C8372D` | `#E05A4C` | Links and eyebrows on paper (dark: 4.76:1 on `--color-surface`, 4.99 on `--color-bg-alt`, 5.31 on `--color-bg`) |
| `--color-rim` | `#8F211B` | `#8F211B` | Button and “beta”-tab shadow, swatches |
| `--color-leaf` | `#74BF4F` | `#74BF4F` | Reserved |

**Blueprint bands**

| Token | Light | Dark | Use |
|---|---|---|---|
| `--color-bp-1` / `--color-bp-2` | `#2468B8` / `#164784` | `#163F78` / `#0B2448` | Band gradient, top to bottom |
| `--color-bp-deep` | `#123A6E` | `#081B38` | Launch banner |
| `--color-on-bp` | `#FFFFFF` | `#FFFFFF` | Headings, ledes and emphasis on blue |
| `--color-on-bp-2` | `#EAF2FF` | `#C9DAF2` | Body text on blue (≥ 4.98:1 light, ≥ 7.3:1 dark) |
| `--color-bp-line` / `--color-bp-line-soft` | `rgb(234 242 255 / .5)` / `/ .24` | `rgb(150 190 240 / .42)` / `/ .2` | Drawing lines, card borders on blue |
| `--color-bp-grid-minor` / `--color-bp-grid-major` | `rgb(234 242 255 / .065)` / `/ .14` | `rgb(140 180 235 / .06)` / `/ .12` | Full-strength grid on bands |
| `--color-bp-panel` / `--color-bp-panel-2` | `rgb(6 22 50 / .30)` / `/ .46` | `rgb(0 0 0 / .24)` / `/ .38` | Solid card fills on blue (no blur) |
| `--color-nav-bg` | `rgb(22 71 132 / .86)` | `rgb(11 36 72 / .80)` | Nav bar (keeps `#EAF2FF` links ≥ 4.5:1 over white paper) |
| `--color-bp-dot-orange` / `-grey` / `-accent` | `#FF9F0A` / `#C3CCD8` / `#6CB8FF` | same | Status dots drawn on blue |
| `--color-paper` | `#EAF2FF` | `#EAF2FF` | The icon’s paper colour (equal to light `--color-on-bp-2`) |

**Paper**

| Token | Light | Dark | Use |
|---|---|---|---|
| `--color-bg` / `--color-bg-alt` | `#FFFFFF` / `#F5F5F7` | `#0B0D12` / `#12151C` | Page / footer, image plates |
| `--color-surface` | `#FFFFFF` | `#171A21` | Cards on paper |
| `--color-text` / `--color-text-2` / `--color-muted` | `#1D1D1F` / `#424245` / `#6E6E73` | `#F5F5F7` / `#D1D1D6` / `#98989D` | Text (each ≥ 4.5:1 on every paper surface) |
| `--color-border` / `--color-border-soft` | `#D2D2D7` / `#E5E5EA` | `#2C2F36` / `#232730` | Hairlines |
| `--color-grid` / `--color-grid-major` | `rgb(36 104 184 / .055)` / `/ .10` | `rgb(138 182 238 / .045)` / `/ .085` | Faint grid on paper |
| `--color-tint` / `--color-tint-text` | `rgb(36 104 184 / .09)` / `#1D5DA6` | `rgb(138 182 238 / .14)` / `#8AB6EE` | Glyph squircles, OpensFromBadge, Beta badge, selected sidebar row |
| `--color-bp-link` | `#2468B8` | `#8AB6EE` | Feature-list ticks, Note asides |
| `--color-dot-orange` / `-grey` / `-green` / `-accent` | `#FF9500` / `#8E8E93` / `#28A745` / `#007AFF` | `#FF9F0A` / `#8E8E93` / `#30D158` / `#0A84FF` | Status dots on paper (accent = the app’s system accent colour) |

**Type.** System stacks only (`--font-sans` is the mockups’ `--font-text`):

```css
--font-display: -apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, "Helvetica Neue", sans-serif;
--font-sans:    -apple-system, BlinkMacSystemFont, "SF Pro Text",    system-ui, "Helvetica Neue", sans-serif;
--font-mono:    ui-monospace, "SF Mono", SFMono-Regular, Menlo, monospace;
```

| Role | Desktop | Mobile (≤ 820 px) | Notes |
|---|---|---|---|
| Hero h1 | 64–72 px | 40 px | Display 700, −0.015em, “beta” on a red tab |
| Closing CTA h2 | 64 px | 38 px | Display 700 |
| Page h1 | 44–56 px | 32–36 px | Display 700, −0.012em |
| Section h2 | 48 px | 32 px | Display 600, −0.005em |
| Eyebrow, lede | 21 px | 17–18 px | Display 600 (eyebrow); Text 400, +0.011em (lede) |
| Body | 17 px, line-height 1.47 (prose 1.6) | 16 px | Text 400, **−0.022em** |

- Red is the brand colour. **Never use red to mean danger** on the site (the delete-sheet screenshots are the only exception, because they show the app).
- Container `1180px` with `40px` gutters (`16px` at 820 px and below), prose `max-w-3xl`, home sections `104px` vertical padding (`64px` on mobile), as in the design README.

### 5.2 Blueprint grid

A decorative background of 32 px minor and 160 px major lines. Pure CSS (`background-image` with `linear-gradient`s); no images. It’s `aria-hidden` decoration and must not reduce text contrast below AA.

- **On blue bands** it runs full-bleed at full strength (`--color-bp-grid-*`), unmasked.
- **On paper** it’s faint (`--color-grid*`) and faded at the section’s top and bottom edges with a mask: home Features, Requirements and Open source, the help index body, and the press body.
- **Not behind long reading**: help-article body, privacy, terms, support and the releases list sit on plain paper. The help article shows the faint grid only behind its title block.

### 5.3 Nav

- Left: 30 px app icon + “Stewed” (links to `/`).
- Links: Help, Releases, Press, Support, then GitHub (only when `REPO_PUBLIC`), then a pill CTA whose label and target follow the release state (§7.3).
- Sticky, a translucent blueprint-blue bar (`--color-nav-bg`, `backdrop-filter: saturate(180%) blur(20px)`) with white text on every page. It’s the only blurred surface on the site (R5.2).
- Below 820 px the links collapse into a `<details>`/`<summary>` menu button. No JavaScript.
- The current page’s link has `aria-current="page"`.

### 5.4 Footer

Centred, after atleast.app’s Footer, on `--color-bg-alt` with a top hairline:

1. App icon.
2. “Stewed is developed by [BrightDigit logo]” (logo SVG copied from atleast.app’s `BrightDigitLogo`, linking to `COMPANY_URL`).
3. Link row: Help, Release Notes, Press Kit, Support, Privacy Policy, Terms of Use, GitHub (only when `REPO_PUBLIC`), brightdigit.com.
4. “© 2026 BrightDigit.” followed by “Stewed is free and open source under the MIT License.” when `REPO_PUBLIC`, or “Stewed is free. MIT licensed, source coming soon.” when not.
5. “Xcode, macOS and iCloud are trademarks of Apple Inc. Stewed isn’t affiliated with or endorsed by Apple.”
6. Optional: one `aria-hidden` drawing line, e.g. “DWG. STW-001 · Help” (R5.5). No version in it.

### 5.5 Shared components

- **BaseLayout**: `<html lang="en">`, BaseHead (§17), skip link (“Skip to content”), Nav, optional LaunchBanner, `<main id="content">`, Footer.
- **ContentLayout** (month.bar): a **PageHeaderBand** (short blue band: breadcrumb Stewed / Page, h1, lede, optional “Last updated”), then the content on plain paper in a prose column. Used by privacy, terms, support.
- **PageHeaderBand**: the short blue band above. Also opens `/help`, `/releases` and `/press`.
- **HelpLayout**: all paper. A title block (breadcrumb Stewed / Help / Topic, h1, lede, OpensFromBadge, Updated) on the faint grid, then a left topic sidebar (232 px) styled as a macOS source list (group labels, the current page as a tinted capsule with `aria-current`), the article (fluid, max `max-w-3xl`), and a right “On this page” TOC (200 px) built from `h2`s. Under 1024 px it’s one column, with the sidebar and the TOC each as a `<details>`. No window chrome (R5.4).
- **NotesLayout**: a bare page (no nav, no footer, no banner) used by `/releases/<tag>` for Sparkle’s update window (§14.2).
- **LaunchBanner** (month.bar): a full-width `--color-bp-deep` bar under the nav, shown only in the beta state (§7.3) and on every page except `/` (the home hero holds the form, and R10.1 can’t spare the height), linking to the home page’s beta waitlist form (email field + **Join the Waitlist**). No script; Buttondown’s own page confirms the sign-up.
- **DownloadCta**: renders the CTA for the current release state (§7.3), used in the hero and the closing section.
- **CommandBox**: a shell command in SF Mono with a non-selectable `$` prompt and a **Copy** button. Without JS the command is still selectable text, and the button is hidden. After copying, the button reads “Copied” for 2 s and announces it through an `aria-live="polite"` region.
- **Kbd**: `<kbd>` with Mac glyphs.
- **StatusDot**: a coloured dot always followed by its text label (never colour alone).
- **QuickHelp**: a card with a “Quick Help” label, a term in SF Mono, a one-sentence definition and “See also”. On the home page it defines **Superseded**; in help articles it carries the “In short” bullets (R9.7).
- **Aside**: DocC-style Note, Important and Tip callouts in articles: hairline border, a coloured left rule and the word label (never colour alone).
- **HeroDrawing**: the hero’s construction drawing (`.agents/designs/assets/hero-drawing.svg`), scaled 1.25× to 350 × 200, with the 160 px icon on it. `aria-hidden`.
- **DimensionDrawing**: the press header art, the icon at 256 px with 1024 pt dimension lines. `aria-hidden`.
- **OpensFromBadge**: the “(?) Opens from …” marker on help cards and articles that the app links to.
- **FeatureRow** (atleast.app): text beside a screenshot on a plate, alternating sides, stacking on mobile.
- **TopicCard**: DocC-style card (glyph in a tinted squircle, title, one line). Home features, help index cards.

### 5.6 Known differences from the designs

The System Blueprint designs (2026-11-02) already follow 1–11 below; they’re kept as rules for the build. The v1 designs in `v1-original/` don’t. Build these, not any mockup that disagrees:

1. **No help search field** on `/help` in v1. Drop it and the “Popular” row stays.
2. **No `press@` address.** The press kit contact is `support@stewed.app`.
3. **GitHub links are gated by `REPO_PUBLIC`** (§4): nav GitHub, footer GitHub, “All releases on GitHub”, “Older releases are on GitHub”, per-release “On GitHub”, “Suggest an edit on GitHub”, support’s “Open an issue on GitHub”, home’s “View on GitHub” / “Report an issue”, press “Source” row.
4. **Download links come only from `releases.json`.** The privacy page names the download host from `DOWNLOAD_HOSTS` (§11), which is GitHub (§2). “On GitHub” and “All releases on GitHub” links go to brightdigit/stewed.app’s Releases (`RELEASES_REPO_URL`), not the app repo’s.
5. **No “build it yourself” block.** The home page’s terminal shows only the Homebrew install (stable state). Remove `git clone … && make xcode`: only BrightDigit-team builds can pass the app’s iCloud gate (app SPEC §10.2), and `make xcode` doesn’t exist.
6. **Terms** name BrightDigit, LLC and Michigan law, and have no “Draft” banner (the maintainer reviews the wording in the PR).
7. **Help card “Runtimes you can’t delete”** links to `/help/runtime-status#cant-delete` (a section, not its own page).
8. **Release notes text** in the designs is invented and partly beyond v1 (for example “Also used by” in the inspector). Real notes come from `releases.json`.
9. **Press “Release date”** reads “In public beta” in the beta state and the first stable release’s date once one exists (§15).
10. **The delete-sheet screenshot** must not show a simulator count that the app’s shared-simulator rule contradicts. Use `src/assets/app/screenshots/{light,dark}-mode/03-delete-confirmation-sheet.png` (the sheet with the checkbox hidden, N = 0, and the real icon) everywhere: the hero overlap, the delete FeatureRow, `/help/deleting-runtimes` and the press kit. Never use v1’s `delete-{light,dark}.png` (“5 simulators”), and never quote a count in copy or alt text.
12. **Designs show `REPO_PUBLIC = false`.** With it on, the gated links in item 3 appear in the same places as in `v1-original/`.
11. **Press “About the developer”** says Stewed is built on BrightDigit’s open-source SimulatorServices and SwoopCloudKit packages, with release data synced by SwoopMistKit.

---

## 6. Release data

### 6.1 Requirements

- **R6.1** `src/data/releases.json` is the single source for every version, build, date, download URL, size, signature and release note on the site, including `/appcast.xml`. Nothing else hard-codes them.
- **R6.2** Stewed’s release CI writes it, through a staging PR that the maintainer merges (§21). People and agents edit it only to replace sample data.
- **R6.3** The build **fails** on invalid data, with a message that names the entry and the field. An invalid push from CI must never produce a deployed site with a broken appcast. (A failed build leaves the previous Pages deployment live.)
- **R6.4** Download URLs are opaque absolute `https` URLs. The site never builds them from a pattern and never parses a tag out of them. The binaries are this repo’s GitHub Release assets (§2), but that’s the release job’s business: the site only reads the URLs it’s given.
- **R6.5** The schema is versioned by this spec. Changing it is a breaking change for the app’s release job (§21.4).

### 6.2 Schema

```jsonc
{
  "$schema": "./releases.schema.json",   // optional, ignored by the site
  "sample": false,                        // true only for placeholder data (§6.5)
  "releases": [ Release, … ]              // any order; the site sorts by build
}
```

`Release`:

| Field | Type | Rule |
|---|---|---|
| `version` | string | `MARKETING_VERSION` / `CFBundleShortVersionString`. `^\d+\.\d+\.\d+$` |
| `build` | integer | `CFBundleVersion` (`CURRENT_PROJECT_VERSION`). ≥ 1. Unique across the file |
| `channel` | `"beta"` \| `"stable"` | Sparkle channel. Betas are GitHub pre-releases in the app SPEC’s terms |
| `betaNumber` | integer | Required and ≥ 1 for `beta`; must be absent for `stable` |
| `tag` | string | Must equal `v{version}-beta.{betaNumber}` for betas and `v{version}` for stable. Unique |
| `date` | string | ISO 8601 date-time with offset, e.g. `2026-11-03T15:04:05Z`. Publication time |
| `minimumSystemVersion` | string | `^\d+(\.\d+){0,2}$`. `"27.0"` for every v1 build |
| `dmg.url` | string | Absolute `https:` URL, hostname in `DOWNLOAD_HOSTS` |
| `dmg.length` | integer | Bytes, > 0 |
| `zip.url` | string | Absolute `https:` URL, hostname in `DOWNLOAD_HOSTS`. This is the Sparkle enclosure |
| `zip.length` | integer | Bytes, > 0 |
| `zip.edSignature` | string | Sparkle EdDSA (Ed25519) signature of the zip, base64: `^[A-Za-z0-9+/]{86}==$` |
| `notes` | string | Release notes, Markdown. Non-empty. Rendered with raw HTML disabled |
| `notesUrl` | string, optional | Absolute `https:` URL to longer notes elsewhere (shown as “More details”) |

Cross-entry rules (all checked at build):

- `build` and `tag` are unique.
- Within one `version`, betas’ `betaNumber`s are unique, and a higher `betaNumber` has a higher `build`.
- If a `version` has a stable entry, its `build` is higher than every beta of that version (app SPEC §10.2: the stable gets its own build one above the last beta, and the next PR must bump the version).
- At most one stable per `version`.
- Unknown fields are an error (strict objects), so a typo in CI fails loudly.

### 6.3 Validation *(mechanism non-normative)*

- `src/lib/releases.ts` exports a zod schema (`ReleasesFile`), the cross-entry checks (`superRefine`), and `loadReleases(json, config)`, which validates and returns entries sorted by `build` descending. Hostname checks take `DOWNLOAD_HOSTS` as a parameter so tests can pass their own.
- Pages and the appcast endpoint import `src/data/releases.json` and call `loadReleases` at module load, so `astro build` throws on invalid data. (A content collection with the `file()` loader and a schema is an acceptable alternative, provided the cross-entry rules still run.)
- `scripts/export-releases-schema.js` *(optional)* writes `src/data/releases.schema.json` from the zod schema (`z.toJSONSchema`) so the release job and editors can validate too.
- `src/lib/releases.test.ts` covers: the sample file is valid; each field rule rejects a bad value; each cross-entry rule; unknown fields; the hostname rule.

### 6.4 Rendering notes

Release notes are Markdown from CI. Render them to HTML at build time with raw HTML disabled (escape it) and links kept. Headings in notes are demoted so they never exceed `h3`. Allowed prefixes like `**New:**`, `**Improved:**`, `**Fixed:**` render as the small labels in the releases design; anything else renders as plain list items.

### 6.5 Sample data (initial commit)

Until the first real release, the file holds **clearly fake, beta-only** sample data. It drives the beta state, the releases page and the appcast in development and PR builds. The maintainer (or the first real release job) replaces it, and the deploy guard (R4.2) refuses to publish it.

```json
{
  "sample": true,
  "releases": [
    {
      "version": "1.0.0",
      "build": 9,
      "channel": "beta",
      "betaNumber": 2,
      "tag": "v1.0.0-beta.2",
      "date": "2026-11-06T17:00:00Z",
      "minimumSystemVersion": "27.0",
      "dmg": { "url": "https://downloads.example.invalid/stewed/v1.0.0-beta.2/Stewed-1.0.0-beta.2.dmg", "length": 18900000 },
      "zip": {
        "url": "https://downloads.example.invalid/stewed/v1.0.0-beta.2/Stewed-1.0.0-beta.2.zip",
        "length": 17800000,
        "edSignature": "U0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUA=="
      },
      "notes": "- **Fixed:** Sample note. Replace this file with real release data before going live."
    },
    {
      "version": "1.0.0",
      "build": 8,
      "channel": "beta",
      "betaNumber": 1,
      "tag": "v1.0.0-beta.1",
      "date": "2026-11-03T17:00:00Z",
      "minimumSystemVersion": "27.0",
      "dmg": { "url": "https://downloads.example.invalid/stewed/v1.0.0-beta.1/Stewed-1.0.0-beta.1.dmg", "length": 18800000 },
      "zip": {
        "url": "https://downloads.example.invalid/stewed/v1.0.0-beta.1/Stewed-1.0.0-beta.1.zip",
        "length": 17700000,
        "edSignature": "U0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUExFU0FNUA=="
      },
      "notes": "- **New:** Sample note. The first beta. Replace this file with real release data before going live."
    }
  ]
}
```

(The signature is base64 of the repeated word “SAMPLE”, padded to 64 bytes; it isn’t a real signature. Builds 8 and 9 follow the app SPEC §10.2 numbering with `BETA_BASE_BUILD = 7`. Tests also use fixtures for the stable and coming-soon states, kept under `src/lib/__fixtures__/`, not in `src/data/`.)

---

## 7. Release state and the download CTA

### 7.1 Derivation

Derived at build time from the validated releases (`deriveReleaseState(releases)` in `src/lib/releases.ts`, unit-tested):

| State | When | `latestStable` | `latestBeta` |
|---|---|---|---|
| `comingSoon` | no releases | — | — |
| `beta` | releases exist, none stable | — | the beta with the highest `build` |
| `released` | at least one stable | the stable with the highest `build` | the beta with the highest `build` **only if** its build is higher than `latestStable.build`, else none |

“Newest” always means highest `build`, never latest `date` or highest version string.

### 7.2 Requirements

- **R7.1** Every CTA on the site (nav pill, hero, closing section, launch banner, support FAQ links, press kit) reads the derived state. None is hand-set.
- **R7.2** In the `beta` state the page never implies a stable build exists, never shows the Homebrew command, and always tells people to turn on **Stewed ▸ Settings… ▸ Include beta updates**, because that setting is off by default (app SPEC §4.5) and without it a beta user stops getting betas.
- **R7.3** Homebrew appears only in the `released` state (the cask follows stable releases only).
- **R7.4** Download buttons link straight to `dmg.url` of the release they name.

### 7.3 States

| Element | `comingSoon` | `beta` | `released` |
|---|---|---|---|
| Launch banner | none | “Stewed is in beta. Join the waitlist by email”, linking to the `/#download` form (email field + **Join the Waitlist**), a plain form POST to BrightDigit’s Buttondown (`BETA_SIGNUP`) | none |
| Nav pill | hidden | “Get the Beta” → `/#download` | “Download” → `/#download` |
| Hero chip | “Coming soon to the Mac” | none | none |
| Primary button | disabled “Not available yet”, sub “Free · Open source · macOS 27” (“Free · macOS 27” if not `REPO_PUBLIC`) | The waitlist form (email field + **Join the Waitlist**), sub “Version {v} beta {n} · Free pre-release” | **Download for Mac**, sub “Version {v} · Free” → `latestStable.dmg.url` |
| Beside the button | The waitlist form (email field + **Join the Waitlist**) | none | CommandBox `HOMEBREW.install` |
| Requirements line | macOS 27 or later · Xcode · iCloud account | same | same |
| Secondary line | — | [Release notes](/releases) · All releases on GitHub (`REPO_PUBLIC` only) | [Latest beta: {v} beta {n}](/releases#{tag}) (only if `latestBeta`) · [Release notes](/releases) · All releases on GitHub (`REPO_PUBLIC` only) |

**The waitlist form** is the site’s only email form (`WaitlistForm`, rendered by `DownloadCta`; there is no separate newsletter form). It is a plain HTML `POST` to `BETA_SIGNUP.action` with the email field, one hidden `tag` input per entry in `BETA_SIGNUP.tags` (`stewed` and `stewed-beta-261210`; Buttondown accepts a repeated `tag`), and Buttondown’s hidden `embed=1`. No script; Buttondown’s own page confirms the sign-up. Sign-ups join BrightDigit’s whole newsletter, not a Stewed-only list, so copy never promises “only release news”.

“{v} beta {n}” is `version` + “ beta ” + `betaNumber` (e.g. “1.0.0 beta 2”). Tags (`v1.0.0-beta.2`) appear only in monospace labels and anchors.

The `#download` anchor is the hero CTA block.

---

## 8. `/appcast.xml`

### 8.1 Requirements

- **R8.1** Served at exactly `https://stewed.app/appcast.xml`, the URL baked into every shipped build’s `SUFeedURL`. It must never move, and it must be valid XML in every state, including `comingSoon` (an empty channel).
- **R8.2** Sparkle 2 format. One `<item>` per release in `releases.json`, both channels, **newest first by `build`**.
- **R8.3** Beta items carry `<sparkle:channel>beta</sparkle:channel>`. Stable items carry no channel element (the default channel). This is what makes the app’s “Include beta updates” setting work.
- **R8.4** The enclosure is the **zip** (Sparkle and Homebrew use the zip; people use the DMG).
- **R8.5** Generation is pure and unit-tested, and the tests parse the output as XML.
- **R8.6** Republishing a build (same `build`) replaces only its own item. The feed never loses a newer item because of an older one.
- **R8.7** The feed contains no tracking parameters and no system-profiling URLs.

### 8.2 Item format

```xml
<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:sparkle="http://www.andymatuschak.org/xml-namespaces/sparkle" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>Stewed</title>
    <link>https://stewed.app</link>
    <description>Updates for Stewed.</description>
    <language>en</language>
    <item>
      <title>Stewed 1.0.0 beta 2</title>
      <pubDate>Fri, 06 Nov 2026 17:00:00 +0000</pubDate>
      <sparkle:version>9</sparkle:version>
      <sparkle:shortVersionString>1.0.0</sparkle:shortVersionString>
      <sparkle:channel>beta</sparkle:channel>
      <sparkle:minimumSystemVersion>27.0</sparkle:minimumSystemVersion>
      <sparkle:releaseNotesLink>https://stewed.app/releases/v1.0.0-beta.2/</sparkle:releaseNotesLink>
      <enclosure url="https://downloads.example.invalid/stewed/v1.0.0-beta.2/Stewed-1.0.0-beta.2.zip"
                 length="17800000"
                 type="application/octet-stream"
                 sparkle:edSignature="U0FN…UA=="/>
    </item>
  </channel>
</rss>
```

| Element | Source |
|---|---|
| `title` | “Stewed {version}” or “Stewed {version} beta {betaNumber}” |
| `pubDate` | `date`, RFC 2822 in UTC |
| `sparkle:version` | `build` (what Sparkle compares) |
| `sparkle:shortVersionString` | `version`, matching the app’s `CFBundleShortVersionString = $(MARKETING_VERSION)` |
| `sparkle:channel` | `beta` for betas; omitted for stable |
| `sparkle:minimumSystemVersion` | `minimumSystemVersion` |
| `sparkle:releaseNotesLink` | `https://stewed.app/releases/{tag}/` (§14.2; trailing slash avoids a redirect) |
| `enclosure` | `zip.url`, `zip.length`, `type="application/octet-stream"`, `sparkle:edSignature` = `zip.edSignature` |

All text is XML-escaped. No `sparkle:criticalUpdate`, phased rollout, delta or `informationalUpdate` elements in v1.

### 8.3 Mechanism *(non-normative)*

- `src/lib/appcast.ts` exports `renderAppcast(releases, { siteUrl })` → string.
- `src/pages/appcast.xml.ts` is a static endpoint (`export const GET`) that returns it with `Content-Type: application/xml; charset=utf-8` (GitHub Pages serves `.xml` as `application/xml` regardless).
- `src/lib/appcast.test.ts` (vitest) checks: well-formed XML (parse with a small XML parser such as `fast-xml-parser` as a dev dependency, or `DOMParser` from `linkedom`); order by build; channel present on betas only; every required element and attribute; escaping of `&`, `<`, quotes in notes/URLs; the empty feed; a republished build doesn’t duplicate items; output for the sample file matches a committed snapshot.

---

## 9. Help

### 9.1 URL contract (requirement)

The app links to these paths. They are an API: **they must exist, keep their anchors, and never 404.** `scripts/check-links.js` fails the build check if any path in `APP_HELP_URLS` (or its `#fragment` id) is missing from `dist/`. An article may be renamed only if its old path keeps a page that redirects (`<meta http-equiv="refresh">` plus a link).

| Path | Opened from in the app | Title |
|---|---|---|
| `/help` | Help ▸ Stewed Help (⌘?) | Stewed Help |
| `/help/deleting-runtimes` | Delete confirmation, Help (?) button (app SPEC §4.2) | Deleting runtimes safely |
| `/help/simctl` | “Can’t Read from simctl” screen (a failed first read), Help (?) button (§4.4, #149) | Can’t Read from simctl |
| `/help/simctl-errors` | `simctl` failure alert, Help (?) button (§4.4) | When a delete fails |
| `/help/icloud` | Sign In to iCloud screen and the iCloud warning banner (§4.4) | Why Stewed needs iCloud |
| `/help/xcode` | Xcode Is Required screen (§4.4) and Settings ▸ Xcode | Xcode and the Command Line Tools |
| `/help/release-data` | Offline banner, and “Release data unavailable” in the sidebar bottom bar and inspector (§4.4) | Release data unavailable |
| `/help/runtime-status` | Inspector ▸ Release ▸ Status, and the superseded-betas info bar. `#cant-delete` covers Bundled with Xcode and Legacy | How runtime statuses work |
| `/help/simulators` | Simulators screen: info bar, inspector, and Delete / Erase / Delete Unavailable confirmations (§4.3) | Managing simulators |
| `/help/install` | Not linked from the app yet; Support and Releases link to it | Installing and updating Stewed |
| `/help/keyboard-shortcuts` | Reference | Keyboard shortcuts |
| `/help/copy-and-export` | Reference (⌘C, Export List…, drag out) | Copying and exporting lists |

### 9.2 Content requirements

- **R9.1** Every article is faithful to the app SPEC (v1). Don’t describe out-of-scope features (app SPEC §6): no in-app download of runtimes, no Move to Runtime, no New Simulator, no deleting legacy runtimes, no multiple windows, no AppleScript/Shortcuts.
- **R9.2** Never imply a delete can be skipped past confirmation. Every delete confirms, Cancel is the default (Return and Esc cancel), and Delete has no key equivalent.
- **R9.3** Never imply release data alone marks a beta safe to delete, or that a later version supersedes an earlier one.
- **R9.4** Don’t quote `simctl` stderr text or JSON field names; they’re not stable. Say “exactly what `simctl` reported”.
- **R9.5** Don’t mention a “Last Booted” value for simulators (real `simctl` data doesn’t provide it).
- **R9.6** Each article that the app opens shows an OpensFromBadge naming where.
- **R9.7** Each article has: title, one-sentence lede, “Updated {date}”, an “In short” box (2–4 bullets, shown as a QuickHelp card, §5.5), `h2` sections (feeding the TOC), and Related links. “Suggest an edit on GitHub” → the file in `SITE_REPO_URL` only when `REPO_PUBLIC`.

### 9.3 Content collection

`src/content.config.ts` defines `help` (glob `src/content/help/*.{md,mdx}`), schema:

```ts
z.object({
  title: z.string(),
  description: z.string().max(160),   // meta description and index card text
  topic: z.enum(['getting-started', 'runtimes', 'simulators', 'troubleshooting', 'reference']),
  order: z.number(),
  opensFrom: z.string().optional(),    // e.g. "Delete confirmation (?)"
  updated: z.coerce.date(),
  related: z.array(z.string()).default([]),  // slugs; the build fails if one doesn't exist
})
```

The slug is the file name. `/help/[slug].astro` renders each with HelpLayout. `legal` holds `privacy` and `terms` with `title`, `description`, `updated`.

### 9.4 Help index (`/help`) — design `04-help`

Header “Stewed Help”, lede “How Stewed decides what’s safe to delete, and what to do when something goes wrong.” A “Popular” row: Deleting runtimes safely, Why iCloud?, Statuses, A delete failed. Topic chips (anchors). Cards grouped by topic in this order:

- **Getting started:** Installing and updating Stewed (`install`), Why Stewed needs iCloud (`icloud`), Xcode and the Command Line Tools (`xcode`).
- **Runtimes:** How runtime statuses work (`runtime-status`), Deleting runtimes safely (`deleting-runtimes`), Runtimes you can’t delete (→ `/help/runtime-status#cant-delete`).
- **Simulators:** Managing simulators (`simulators`).
- **Troubleshooting:** Can’t Read from simctl (`simctl`), When a delete fails (`simctl-errors`), Release data unavailable (`release-data`).
- **Reference:** Keyboard shortcuts (`keyboard-shortcuts`), Copying and exporting lists (`copy-and-export`).

Footer line: “Can’t find an answer? Visit [Support](/support).” plus “or open an issue” only when `REPO_PUBLIC`.

### 9.5 Articles

Each outline is the required content. Wording may be tightened; facts may not change.

**`deleting-runtimes` — Deleting runtimes safely** (designed: `05-help-article`, at 1440 and 390, light and dark). Build the design’s copy, which is faithful to the app SPEC and the shared-simulator rule:
- What gets deleted: a runtime is the disk image that lets Xcode run one version of iOS, watchOS, tvOS or visionOS in Simulator; several GB each; Stewed deletes it with `xcrun simctl runtime delete`. Doesn’t touch Xcode, projects or other runtimes. Bundled with Xcode and Legacy runtimes are listed but Delete is off (→ `runtime-status#cant-delete`).
- Choosing: Runtime ▸ Select Superseded Betas ⌥⌘B or the info bar’s Select selects exactly “Release installed” and “Newer beta installed”. Or click / ⌘-click / ⇧-click. Then Edit ▸ Delete Runtimes… ⌘⌫, the toolbar trash button, or the context menu. “Release available” and “Newer beta available” are never auto-selected.
- The confirmation: always shown, no setting or shortcut skips it; lists name, build, size and the total; “Also delete the N simulators that use them” (on by default); booted-simulator warning (shut down first); Cancel is default, Return and Esc cancel, click Delete or Tab to it and press Space. Callout: “Why doesn’t Return delete?”
- Simulators that go with it: deletes only simulators that **no remaining installed runtime** can run. A beta and the final of the same version share a runtime identifier and share simulators, so deleting a beta whose final is installed leaves its simulators alone (N = 0, checkbox hidden). The checkbox (“Also delete the simulator that uses them” / “Also delete the N simulators that use them”) appears only when deleting the last installed runtime with that identifier. Turning it off keeps every simulator; ones that can’t boot move to Unavailable, where Delete Unavailable… removes them.
- After you delete: rows disappear; the status bar reports e.g. “Deleted 2 runtimes — 12.7 GB freed.” (plus simulator count when simulators were deleted) with Done; decimal GB like Finder. On failure → `simctl-errors`.
- Getting a runtime back: Xcode ▸ Settings… ⌘, ▸ Components ▸ Get; or CommandBox `xcodebuild -downloadPlatform iOS`. Stewed notices new runtimes on its own.
- Related: runtime-status, simctl-errors, simulators, keyboard-shortcuts.

**`runtime-status` — How runtime statuses work.**
- One status per runtime, from the first rule that matches. Table with StatusDot + label + meaning, in the app’s order: Deleting… (spinner); Bundled with Xcode / Legacy (grey); Installed (grey, a final — never superseded); Release installed (orange); Newer beta installed (orange); Release available (orange); Newer beta available (accent); Latest beta (accent). Note: accent dots use your system accent colour; the site shows them in blue.
- The rules in plain words: same platform and same version (`X.Y`) only; something newer must be **installed on this Mac** to supersede a beta or RC; release data alone never does; a later version never does (27.2 doesn’t supersede a 27.1 beta); finals are never superseded even if Apple ships a newer build of the same version; versions compare numerically (27.9 < 27.10).
- “Release available” vs “Release installed”, with the tip to download the final in Xcode first. If both a newer beta and the final exist in release data, “Release available” wins.
- Pills and labels: beta, RC and final come from Apple’s own runtime labels in Apple’s simulator index, not from matching SDK builds. Pills show “Beta N” or “RC N” from Apple’s label (every runtime Apple lists has a label). Release candidates are superseded the same way betas are (by a later installed RC or the final), showing **Release installed** or **Newer beta installed**, not **Installed**. Some RCs become the final: when Apple ships an RC’s build unchanged, release data marks that build final and the runtime turns **Installed**, with nothing new downloaded.
- Inspector Release fields: **Shipped with** names the Xcode (“Xcode 27.0 (27A266a)”; a prerelease Xcode shows its own beta/RC label, e.g. “Xcode 27.0 Beta 1 (27A5194q)”, “Xcode 27.2 RC 1 (27B48)”); **Released** shows the date; **Replaced by** names the final release that replaced it with its date (“iOS 27.0 (24A430), Sep 9, 2026”; a beta replaced only by a newer beta shows “—”). All three show “—” when unknown.
- Offline: Release installed, Newer beta installed and Latest beta still work from your Mac alone. There’s no “Unknown” status (→ `release-data`).
- `## Runtimes you can’t delete` with `id="cant-delete"`: runtimes bundled with Xcode and legacy runtimes that aren’t disk images are listed but can’t be deleted; Delete is disabled, Select Superseded Betas skips them, and the inspector says why. Stewed doesn’t delete legacy runtimes (that would need administrator access). A final bundled with Xcode still counts as installed for superseding a downloaded beta.
- `opensFrom`: Inspector ▸ Release ▸ Status and the superseded-betas info bar.
- Related: deleting-runtimes, release-data.

**`simctl` — Can’t Read from simctl.**
- Meaning: Stewed reads runtimes and simulators with `simctl` from the active Xcode. The screen shows only when the **first** read fails (a later failed re-read keeps the last lists). Never “0 runtimes” or “Nothing to clean up” in its place.
- Buttons, as the app has them (app SPEC §4.4): Help (?) in the bottom-leading corner (this page); a link-style **Show Details…** (opens the Activity window at this read: command, exit code, standard error); **Open Xcode** with **Choose Xcode…** in its menu (opens Settings ▸ Xcode); **Retry**, the default (Return).
- The Activity window: Window ▸ Activity ⌥⌘0, newest first, a disclosure per entry; ⌘C copies the selected entries.
- Common fixes, generic only: open Xcode once and let it finish setting up (Xcode ▸ Settings ▸ Components); use a full Xcode, not the Command Line Tools (→ `xcode`); wait and Retry after a restart or Xcode update; restart the Mac.
- Getting help: copy the Activity entry (⌘C) into a support message.
- Don’t quote `simctl` stderr (R9.4) and don’t document per-cause messages (app work, brightdigit/Stewed#204). Different from `simctl-errors`, the alert after a delete or other action.
- Related: simctl-errors, xcode.

**`simctl-errors` — When a delete fails.**
- Stewed runs `simctl` once per runtime and simulator, so one failure doesn’t stop the rest.
- The alert names the runtime that failed, says what still succeeded (“The other 3 runtimes were deleted.”), and shows “simctl reported:” with the exact output in a monospaced box. Buttons: Help, Show Details… (opens the Activity window at the failed command), a fix when there is one, and OK (default).
- Booted simulator: **Shut Down & Retry** shuts it down and retries only the runtimes that failed. Stewed shuts down booted simulators before deleting anyway; this covers a shutdown that failed.
- Other causes, phrased generally: the runtime is in use or changed while deleting; try again after quitting Simulator, or restart the Mac. If it keeps failing, contact support with what `simctl` reported (copy it from the alert).
- Related: deleting-runtimes, simulators, `/support`.

**`icloud` — Why Stewed needs iCloud.**
- Stewed reads release data (Apple’s beta/RC/final runtime labels, which Xcode shipped a runtime, when a final came out, what replaced it) from a public CloudKit database run by BrightDigit. Only signed-in iCloud users can read it, which keeps out anonymous abuse and means no key ships in the app.
- What you see when you’re not signed in (or iCloud is restricted or needs attention): with cached or bundled release data on the Mac, the main window stays usable with an iCloud warning banner above the Runtimes list (“You’re not signed in to iCloud…”, “iCloud is restricted on this Mac…”, or “iCloud isn’t available right now…”, with **Sign In to iCloud…** or **Open System Settings**). Only when Stewed has no release data at all does it show the full-window screen (**Sign In to iCloud**, or **iCloud Isn’t Available** when the account needs attention) with an alert (**You’re Not Signed In to iCloud**, **iCloud Is Restricted**, or **iCloud Isn’t Available**). The screen says “Stewed uses your iCloud account to load Apple’s release data.” plus a sentence for the status. At launch Stewed doesn’t wait for iCloud: the main window opens with no banner, and a banner or the screen appears only if the answer needs one. The banner has a **Show Details…** button (opens the Activity window). Being offline isn’t treated as signed out: it opens the main window with the offline banner instead (→ `release-data`). (If Xcode is missing, “Xcode Is Required” comes first.)
- What Stewed does with it: checks that you’re signed in, then reads public records. It never writes to your iCloud and doesn’t ask for your name, email or contacts.
- Fixing it: click **Sign In to iCloud…** or **Open System Settings** and sign in to or verify your Apple Account. Mention Apple’s System Status page for “iCloud Account & Sign In” issues when iCloud isn’t available right now. Stewed re-checks on account change, app activation or network return (no relaunch, no polling) and refreshes release data once iCloud is usable.
- `opensFrom`: the Sign In to iCloud screen and the iCloud warning banner.
- Related: release-data, xcode, `/privacy`.

**`xcode` — Xcode and the Command Line Tools.**
- Stewed needs a full copy of Xcode. The Command Line Tools on their own don’t include simulators.
- “Xcode Is Required” screen: **Get Xcode** (default) and **Choose Xcode…**. Stewed notices when Xcode appears (in `/Applications` or via `xcode-select`) and opens its main window, no relaunch.
- Settings ▸ Xcode: lists **Automatic** (default) first, then each installed Xcode, newest first (e.g. “Xcode-beta 27.3 (27C5045e)”), with a note under the pop-up saying which Xcode is in use and why. Automatic uses the Xcode selected with `xcode-select` when it’s a full Xcode, otherwise the newest installed Xcode, betas included. Picking one pins it; if the pinned Xcode is deleted, Stewed clears the pin and goes back to Automatic (reinstalling it doesn’t pin it again). Changing the setting re-reads runtimes and simulators from that Xcode straight away. The chosen Xcode runs every `simctl` command and decides “Shipped with” in the inspector. Choose Xcode… on the required screen sets the same setting.
- `opensFrom`: the Xcode Is Required screen and Settings ▸ Xcode.
- Related: icloud, install.

**`release-data` — Release data unavailable.**
- What release data adds: the beta, RC or final label for every runtime Apple lists (from Apple’s simulator index, including “Beta N” and “RC N” pills), “Release available”, “Newer beta available”, Shipped with, Released, Replaced by. Release data still never supersedes a beta on its own.
- Freshness: the sidebar’s bottom bar shows “Release data updated {time} ago”. Stewed refreshes when it launches and when you come back to it, at most once an hour; View ▸ Refresh ⌘R forces it.
- Offline: Stewed keeps the last data it loaded and ships with a recent snapshot. When not connected to the internet (or unable to reach iCloud), it stays in the main window and shows “Can’t reach iCloud. Statuses use release data from {age}.” with **Retry** and **Show Details…** (clears when the network returns; never asks you to sign in). Only when it has neither a cache nor a snapshot does it show “Can’t load release data. Statuses use only the runtimes installed on this Mac.” with **Retry**, “Release data unavailable” in the sidebar, and a note in the inspector. Account issues show the iCloud warning banner instead (→ `icloud`).
- What still works: deleting, Select Superseded Betas, and the statuses Release installed, Newer beta installed and Latest beta. Nothing shows “Unknown”.
- If it persists: check your connection and that you’re signed in to iCloud (→ `icloud`).
- `opensFrom`: the offline banner, sidebar and inspector.

**`simulators` — Managing simulators.**
- Simulators screen (sidebar ▸ All Simulators or Unavailable): grouped by runtime, with state (Booted has a green dot) and data size; “Unavailable — runtime not installed” last.
- Commands (act on the selection): Boot ⌘B, Shut Down ⇧⌘B, Show Data in Finder ⇧⌘R, Copy UDIDs ⌥⌘C, Copy Data Paths, Erase Contents…, Delete N Simulators… ⌘⌫. Erase Contents…, Delete N Simulators… and Delete Unavailable… open confirmation sheets with a Help (?) button; Cancel is default (Return/Esc cancel) and the destructive button has no key equivalent.
- Unavailable: the info bar counts simulators whose runtime isn’t installed and offers **Delete Unavailable…** with a Help (?) button; it confirms, then removes exactly those.
- Inspector: a summary and **Show Runtime**.
- Deleting a simulator deletes its apps and data. It can’t be undone.
- `opensFrom`: the Simulators info bar, inspector and confirmation sheets.
- Related: deleting-runtimes, keyboard-shortcuts.

**`install` — Installing and updating Stewed.**
- Requirements: macOS 27 or later, a full Xcode, a signed-in iCloud account.
- Download: the DMG from the home page; open it and drag Stewed to Applications. It’s signed with Developer ID and notarized by Apple. Text follows the release state: in `beta`, “Homebrew arrives with 1.0”; in `released`, CommandBox `HOMEBREW.install` and `HOMEBREW.upgrade`.
- Updates: Sparkle checks on its own; Stewed ▸ Check for Updates… checks now.
- Betas: turn on Stewed ▸ Settings… ▸ Include beta updates (off by default). Leaving the beta: turn it off; Stewed never downgrades, so you stay on your beta until the next stable release, which is newer.
- Why not the Mac App Store: Stewed runs `xcrun simctl`, which a sandboxed app can’t.
- Uninstall: quit Stewed and move it to the Trash (or `HOMEBREW.uninstall` if you installed with Homebrew). Your runtimes and simulators aren’t affected.
- Related: `/releases`, icloud, xcode.

**`keyboard-shortcuts` — Keyboard shortcuts.** Tables from app SPEC §5, grouped by menu, glyphs in `<kbd>`: Settings… ⌘,; Export List… ⇧⌘E; Close Window ⌘W; Copy ⌘C; Copy Paths / Copy UDIDs ⌥⌘C; Delete… ⌘⌫ (always confirms); Select All ⌘A; Find ⌘F; Hide/Show Sidebar ⌃⌘S; Hide/Show Inspector ⌥⌘I; Refresh ⌘R; Select Superseded Betas ⌥⌘B; Show in Finder / Show Data in Finder ⇧⌘R; Boot ⌘B; Shut Down ⇧⌘B; Window ▸ Stewed ⌘0; Window ▸ Activity ⌥⌘0; Help ▸ Stewed Help ⌘? (opens `stewed.app/help`). Plus selection: click, ⌘-click, ⇧-click; in the delete confirmation Return/Esc/⌘. cancel and Tab then Space deletes. Note that Edit ▸ Copy, Delete and Show in Finder follow the focused table.

**`copy-and-export` — Copying and exporting lists.**
- ⌘C copies one line per selected row: runtimes as `iOS 27.0 Beta 5 (24A5318c) <path>`, simulators as `iPhone 17 Pro (iOS 27.0) Booted <UDID>` (examples).
- ⌥⌘C copies runtime paths or simulator UDIDs, following the focused table. Copy Data Paths is in the Simulator menu and the context menu.
- File ▸ Export List… ⇧⌘E saves the current table as CSV or JSON.
- Dragging rows out drops the same plain text as Copy.

---

## 10. Home page (`/`) — design `01-home`

Sections in order. Blue bands are marked; everything else is paper (R5.1).

1. **Launch banner** (beta state only, §7.3).
2. **Hero** (blue band): **HeroDrawing** with the app icon at **160 px** (the drawing is 200 px tall; no dashed outer circle; the hero’s top padding is 12 px to pay for it) → “Stewed” → “Safely delete old betas.” (h1, 64–72 px, one line on desktop, “betas” on a red tab) → one-line lede “Stewed finds the beta simulator runtimes you’ve replaced and deletes them when you confirm.” → DownloadCta (§7.3, `id="download"`, without its own sub line) → one meta line: the beta form’s sub (“Version … · Free pre-release”), “macOS 27 or later”, “Xcode”, then the secondary links, joined by “ · ” → main-window screenshot (`{light,dark}-mode/01-runtimes-main` via `<picture>` and `prefers-color-scheme`) with the N = 0 delete sheet overlapping (desktop only, §5.6.10).
   - **Scroll walkthrough** (`HeroSequence`, ported from mistico.dev): with JS and no reduced-motion preference, the screenshot becomes a sticky stage. Scrolling moves a cursor to the toolbar’s trash button, clicks (ripple) and swaps to `03-delete-confirmation` (full window with the sheet), then moves to the sheet’s Delete button and clicks. Scrolling up reverses it. While it plays, the pins, leaders and overlapping sheet fade out after the first few percent. Without JS or with reduced motion, the static screenshot, pins and overlapping sheet above are what shows. The runway sits below the screenshot’s top edge, so R10.1 is unaffected.
   - **Pins** 1–3 sit on the frame’s edge, outside the screenshot, with hairline leaders to their targets (info bar, Status column, inspector). They never cover app UI. The legend under the screenshot is an `<ol>` with the same numbers; the pins themselves are `aria-hidden`.
2a. **Savings** (`HomeSavings`, paper + grid): eyebrow “Reclaim space”, “Old betas add up.”, one line of copy, and an abstract 3D pie (CSS only, no figures). The “Old beta runtimes” slice grows, then lifts out as “Space reclaimed”, driven by a CSS scroll-driven animation (`animation-timeline: view()`). Without support, or with reduced motion, it shows the final state.
3. **How Stewed decides what’s safe** (blue band): “A beta is only superseded when something newer is already on your Mac.” with a **QuickHelp** card defining *Superseded* (“A beta runtime is superseded when a newer beta, or the final, of the same platform and version is installed on this Mac.” See also → `/help/runtime-status`). No intro paragraph and no example cards. Three rules: release data alone never counts; a later version never counts; some runtimes can’t be deleted. Ends with “Select Superseded Betas ⌥⌘B selects exactly the superseded ones. You still confirm every delete.” and “How statuses work →” (`/help/runtime-status`).
4. **Features** (paper + grid): “A Mac app for a messy folder.” (no intro paragraph). FeatureRow “Every delete is confirmed.” (with the N = 0 delete sheet, two bullets), FeatureRow “Simulators, too.” (context-menu screenshot, two bullets), then three TopicCards: Copy and export, Stays current, Made for the Mac, one short sentence or two each. “Also deletes the simulators that only those runtimes could run.” stays exactly that.
5. **Requirements** (paper + grid): “What you need.” macOS 27 or later; Xcode (→ `/help/xcode`); An iCloud account (“Stewed reads Apple’s release data from iCloud. Nothing is saved to your account.” → `/help/icloud`). Three equal cards, no Required badge, no identity list and no Mac App Store line (both live in help and support).
6. **Open source** (paper + grid): “Free, and MIT licensed.” With `REPO_PUBLIC`: “Stewed’s source is on GitHub. Read how it decides what’s superseded, file an issue, or send a pull request.” + View on GitHub + Report an issue. Without: “Stewed is MIT licensed. The source is coming soon.” Both show SimulatorServices (“The Swift package Stewed uses to run `simctl`.”) and SwoopCloudKit (“The Swift package Stewed uses to read Apple’s release data.”), linking to their public repos, then “Stewed deletes runtimes with Xcode’s own `xcrun simctl runtime delete`.” In the `released` state a CommandBox with the Homebrew install follows (no imitation terminal output, R5.4); otherwise it’s omitted (§5.6.5).
7. **Closing CTA** (blue band, one soft radial glow behind the icon, no glass): icon, “Clear out old runtimes and simulators.”, “Free for macOS 27 or later.”, DownloadCta again (no `id`).

Requirements:

- Every version and link in 1–7 comes from the derived state; nothing is hard-coded.
- **R10.1 The fold.** Measured in CSS px from the top of the page (beta state; the home page has no launch banner). The “download button” is the button itself (the beta form’s submit button), not the form:
  - at a 1440 × 900 viewport, the hero download button’s bottom edge is at **≤ 640 px** and the screenshot’s top edge at **≤ 760 px**, so the window’s title bar shows above the fold;
  - at 1280 × 800, the whole download button is visible;
  - at 390 × 844, the download button is visible.
  The designs measure 637 / 749 at 1440 × 900 and 1280 × 800, and 652 at 390 (design README).

## 11. Privacy (`/privacy`) — design `07-privacy`

### 11.1 Requirements

The privacy page must match the app’s real network surface (app SPEC v1) and this site:

- **R11.1** **No cookies, ads or embedded third-party content** on the site. Website analytics are cookie-free **Plausible** (`ANALYTICS`): page views and the tagged events in §17.1, totals only, no IP address stored; never loaded on `/appcast.xml` or `/releases/{tag}/`. The privacy page’s “This website” section names Plausible, what it records and links its data policy (`PLAUSIBLE_DATA_POLICY_URL`), and the services table has a Plausible row. The one exception to “no data” is the home page’s Join the Waitlist form: a plain HTML POST of the email address to Buttondown, sent only when submitted. Buttondown runs BrightDigit’s newsletter: the address joins that list (not a Stewed-only list), tagged with `BETA_SIGNUP.tags`, and can unsubscribe at any time. The page names Buttondown and the tags in “This website” and in the services table, rendered from `BETA_SIGNUP`. No analytics, ads or crash-reporting SDK in the app.
- **R11.2** **iCloud is read-only for public release data.** Stewed checks the account status, then queries BrightDigit’s public CloudKit database. It never writes to the user’s iCloud and doesn’t request name, email or contacts. The data is about Apple’s software releases, not the user.
- **R11.3** **Runtime and simulator information stays on the Mac.** Stewed runs `xcrun simctl` and reads the Xcode settings it needs, and sends none of it anywhere. A release-data cache lives in its Application Support folder.
- **R11.4** **Sparkle**: update checks fetch `https://stewed.app/appcast.xml`, which exposes the IP address and Stewed version (user agent) like any request. **No system profile is sent** (Sparkle system profiling stays off; tracked in brightdigit/Stewed). Update downloads come from the download host(s) in `DOWNLOAD_HOSTS`, named by `name` with a link to `privacyUrl`.
- **R11.5** The site and the appcast are hosted on **GitHub Pages**; GitHub may keep server logs (link to GitHub’s privacy statement).
- **R11.6** Homebrew’s own analytics policy applies to Homebrew (only if you install with `brew`).
- **R11.7** If anything in the app or site changes these facts (analytics turned on, a new service, a different download host), the page changes in the same PR or release. Build guards: `assertPrivacyMatchesAnalytics` fails the build unless “This website” matches `ANALYTICS.provider` (names Plausible and links its data policy when on, says “no analytics” when off) and the page never says we collect nothing, and `assertPrivacyDescribesSignup` fails it unless `privacy.mdx` renders `BETA_SIGNUP.serviceName`, `.privacyUrl` and `.tags` from config with no tag typed by hand (both in `src/lib/legal.ts`, called from `src/pages/privacy.astro`).

### 11.2 Content

Header: “Privacy Policy”, lede “The Stewed app doesn’t track you. iCloud is used only to read public release data. This website counts visits with Plausible, without cookies.”, “Last updated {date}”. Three summary cards (No tracking: no analytics or crash reporters in the app, cookie-free Plausible counts on the site; iCloud reads only; Your Mac stays yours). Sections: intro (who: BrightDigit, LLC; covers the app and stewed.app), What Stewed reads on your Mac, iCloud, Updates, This website, Services involved (table: Apple iCloud (CloudKit) — reading public release data and the account-status check; GitHub — hosting this website and the update feed; each `DOWNLOAD_HOSTS` entry — the app downloads (merge with the GitHub row if the host is GitHub); Buttondown — only if you join the waitlist: the email address, on BrightDigit’s newsletter list, tagged with `BETA_SIGNUP.tags`; Plausible — counting visits without cookies, when `ANALYTICS` is on; Homebrew — only if you install with `brew`), “We don’t sell or share data.” plus the one thing we do have (the waitlist email), Changes (history public on GitHub only when `REPO_PUBLIC`), Contact (`SUPPORT_EMAIL`). Markdown in `src/content/legal/privacy.mdx`, reading config values.

---

## 12. Terms of Use (`/terms`) — design `09-terms`

Plain-English terms adapted from month.bar’s and atleast.app’s, minus month.bar’s non-commercial limit:

- Covers the Stewed app for Mac and stewed.app. Effective/last updated date.
- **The app is open source:** free, MIT License; the licence governs the software and wins on any conflict. Link to the licence text (repo `LICENSE` when `REPO_PUBLIC`, otherwise the standard MIT text at `https://opensource.org/license/mit`).
- **Provided as is:** no warranty, as the MIT License says; BrightDigit, LLC isn’t liable for any claim, damages or other liability from using it.
- **Deleting is permanent:** Stewed deletes runtimes and simulators only when you confirm; deletes can’t be undone; simulator data is lost; runtimes can be downloaded again from Xcode ▸ Settings ▸ Components; you’re responsible for what you delete.
- **iCloud and Apple services:** a signed-in iCloud account is required; Apple’s terms apply; release data is informational and may be incomplete or late.
- **Names and trademarks:** Stewed and its icon are BrightDigit’s; Xcode, macOS and iCloud are Apple’s; not affiliated with Apple.
- **This website:** you may link to and quote it; screenshots and the press kit may be used to write about Stewed.
- **Governing law:** Michigan, USA, without regard to conflict-of-law rules.
- **Changes and contact:** we update the date when terms change; `SUPPORT_EMAIL`.

No “Draft” banner. The maintainer reviews the wording in the PR.

---

## 13. Support (`/support`) — design `08-support`

- Header “Support”, lede “Answers to common questions, and how to reach us.”
- Contact cards: “Report a bug or request a feature” → GitHub issues (`REPO_PUBLIC` only), “Include your macOS, Xcode and Stewed versions.”; “Email support” → `mailto:` `SUPPORT_EMAIL`. Without `REPO_PUBLIC`, email is the only card.
- FAQ (`<details>`, each with an `id` for deep links), as designed: Is it safe to delete a beta runtime?; Why does Stewed need iCloud?; A beta says “Release available”. Why isn’t it selected?; Can I use Stewed with just the Command Line Tools?; Why isn’t Stewed on the Mac App Store?; How do I get beta versions?; How do I uninstall Stewed? (the `brew` line only mentions Homebrew “if you installed with Homebrew”). Added 2026-11-24 from the pain-point research (§1.2): Will deleting a runtime break Xcode?; Why is “System Data” so big on my Mac?; Does Delete Unavailable free runtime space?; Does Stewed need sudo, or System Integrity Protection turned off?; A runtime I deleted came back after a restart. Why? Each links to its help article.
- Closing card → `/help`.

---

## 14. Releases

### 14.1 `/releases` — design `06-releases`

- **R14.1** Lists every release from `releases.json`, newest first by `build`, each with `id="{tag}"` for deep links from the CTA and appcast.
- Header “Release Notes”, lede “What’s new in each version of Stewed. Stable releases go to everyone. Betas are for people who opt in.”
- Filter: All / Stable / Beta as a segmented control. Works without JS by showing everything; with JS it filters and updates `?channel=`.
- Each entry: date (`<time>`), tag (mono), “Stewed {version}[ beta {n}] ({build})”, badge Beta or Stable, “Latest” on `latestStable` (and on `latestBeta` in the beta state), rendered notes, and links **DMG** (`dmg.url`, with size in decimal MB) and **Zip** (`zip.url`), plus “More details” (`notesUrl`) and “On GitHub” (`{RELEASES_REPO_URL}/releases/tag/{tag}`) only when `REPO_PUBLIC`.
- Empty state (`comingSoon`): “No releases yet.”
- Sidebar: **Getting updates** (Check for Updates…; Stable — everyone; Beta — Stewed ▸ Settings… ▸ Include beta updates), **Homebrew** (`released` only: “The cask follows stable releases.” + `HOMEBREW.upgrade`), **Leaving the beta** (never downgrades, as in §9.5 `install`).
- “Older releases are on GitHub.” only when `REPO_PUBLIC`.

### 14.2 `/releases/{tag}` — Sparkle release notes pages

- **R14.2** One page per release at `/releases/{tag}` (e.g. `/releases/v1.0.0-beta.2`). It’s what `sparkle:releaseNotesLink` points to, so it must exist for every appcast item.
- Uses NotesLayout: no nav, footer, banner or website analytics (`BaseHead analytics={false}`); the title “Stewed {version}[ beta {n}]”, the date, and the rendered notes; system font; light and dark; readable in Sparkle’s small update window (about 500 px wide). A small “All release notes” link to `/releases`. `noindex`, excluded from the sitemap.

---

## 15. Press kit (`/press`) — design `10-press`

- PageHeaderBand “Press Kit”, lede, **Download Press Kit (.zip)** → `/downloads/stewed-press-kit.zip`, with the **DimensionDrawing** as header art. The rest is on paper with the faint grid.
- **Fact sheet:** Developer BrightDigit; Founder Leo Dion; Platform macOS 27 or later; Price Free; License MIT, open source; Release date (derived: “In public beta” in `beta`, the first stable’s date in `released`, “To be announced” in `comingSoon`); Latest version (derived); Website stewed.app; Source (only when `REPO_PUBLIC`).
- **Descriptions:** short and long, each with a Copy button, text as designed.
- **Key features:** six, as designed.
- **App icon:** 1024/512/128 PNG downloads (`app-icon/icon-{size}.png` from the app's `make web-assets`), the six appearances (Default, Dark, Clear light, Clear dark, Tinted light, Tinted dark) shown as tiles and included in the zip, and the usage note as designed.
- **Screenshots:** Runtimes light/dark, Simulators light/dark, Delete confirmation (the N = 0 sheet, §5.6.10).
- **Asset source and names:** every icon and screenshot comes from brightdigit/Stewed's `make web-assets` (`Marketing/Web/`), copied by hand into `src/assets/app/` with the script's file names and folders unchanged (`rsync -a --delete --exclude .DS_Store <Stewed>/Marketing/Web/ src/assets/app/`). Press downloads keep those names: `src/assets/app/<path>` is published as `/press/<path>`.
- **Brand colours:** Pot red `#C8372D`, Lid red `#DA4B3E`, Rim `#8F211B`, Blueprint `#2468B8 → #164784`.
- **About the developer** (§5.6.11) and **Contact** (`SUPPORT_EMAIL`).
- **Zip at build time** *(mechanism non-normative)*: `scripts/generate-press-kit-zip.js` (prebuild, like atleast.app’s) copies the files listed by `pressFiles()` (src/lib/press-kit.js) from `src/assets/app/` to `public/press/` (gitignored), then zips `public/press/app-icon/*` (including the six appearance PNGs), `public/press/screenshots/*` and a generated `README.txt` (fact sheet + descriptions + contact) into `public/downloads/stewed-press-kit.zip`. The zip is gitignored and rebuilt every build.

---

## 16. 404 — design `11-404`

`src/pages/404.astro` (GitHub Pages serves `404.html`), one full blue band: a small `aria-hidden` drawing of the icon with a dimension line, “404 / page not found”, “This page has been cleaned up.”, “We couldn’t find the page you’re looking for. It may have moved, or the link may be out of date.”, buttons Go to the home page and Browse Help. `noindex`.

---

## 17. SEO and metadata

- `BaseHead`: `<title>` as “{Page} · Stewed” (home: “Stewed: safely delete old beta simulator runtimes”), meta description (≤ 160 chars), canonical URL (`SITE_URL` + path in the trailing-slash form Pages serves, e.g. `/help/icloud/`), `theme-color` for light and dark, favicon set and `apple-touch-icon` (from the real Icon Composer exports), `color-scheme` meta.
- **Open Graph / Twitter:** `og:type` website (article for help), `og:title`, `og:description`, `og:url`, `og:image` `https://stewed.app/og.png` (1200 × 630, from `.agents/designs/assets/og-image.png`; it shows no version, so it never goes stale), `og:site_name` Stewed, `twitter:card` `summary_large_image`.
- **Content-Security-Policy:** Astro 7’s `security: { csp: true }` emits a `<meta http-equiv="content-security-policy">` on every page. `BaseHead` registers the site’s directives through `applyCsp(Astro.csp, ANALYTICS)` (`src/lib/csp.ts`):
  - `default-src 'self'`, `img-src 'self' data:`, `font-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `connect-src 'self'`.
  - `form-action 'self'` plus the origin of `BETA_SIGNUP.action` (`https://buttondown.com`), derived from `src/config.ts`, never a literal, so the home page’s Join the Waitlist forms can post.
  - `script-src 'self'` plus SHA-256 hashes that Astro computes for every inlined `<script>`; `style-src 'self'` plus hashes for inlined `<style>`, and `style-src-attr 'unsafe-inline'` for `style="…"` attributes. The hashes are one site-wide list, the same on every page. No `'unsafe-inline'` for scripts, so inline event handlers (`onclick=`) and `javascript:` URLs never run. Stylesheets stay external (`inlineStylesheets: 'never'`).
  - With Plausible on (`ANALYTICS.provider`), the origin of `ANALYTICS.scriptSrc` joins `script-src` and the origin of `ANALYTICS.eventEndpoint` joins `connect-src` (both `https://plausible.io`), derived by `analyticsCspOrigins()` in `src/lib/analytics.ts`, never typed as literals. With it off, neither is allowed. The Plausible `<script>` is external (`src`), so it needs no hash, and events use tagged-event CSS classes, so there are no inline handlers.
  - A meta CSP can’t carry `frame-ancestors`, `report-uri`/`report-to` or `sandbox`, and GitHub Pages can’t send headers, so the site has no clickjacking protection and no violation reports.
  - `make check-csp` (`scripts/check-csp.js`, rules in `scripts/lib/csp-check.js`) reads the CSP meta back out of every `dist/**/*.html` and fails if a page lacks one, a `<form action>`/`formaction` origin isn’t allowed by `form-action`, an executable inline `<script>` (not `application/ld+json`) isn’t hashed in `script-src`, an external script’s origin isn’t allowed, an inline `<style>` isn’t hashed, or a page has an inline event handler or `javascript:` URL. A new form target or third-party script needs a `src/lib/csp.ts` change first.
- **Sitemap:** `@astrojs/sitemap`, excluding `/releases/v*` and 404. `public/robots.txt`: allow all, `Sitemap: https://stewed.app/sitemap-index.xml`.
- **JSON-LD** on the home page (`Schema.astro`):

```json
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "Stewed",
  "description": "Safely delete old beta simulator runtimes.",
  "applicationCategory": "DeveloperApplication",
  "operatingSystem": "macOS 27",
  "url": "https://stewed.app",
  "softwareVersion": "<latestStable.version, or latestBeta as “1.0.0 beta 2”; omitted in comingSoon>",
  "downloadUrl": "<the hero button's dmg.url; omitted in comingSoon>",
  "license": "https://opensource.org/license/mit",
  "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
  "publisher": { "@type": "Organization", "name": "BrightDigit", "url": "https://brightdigit.com" }
}
```

Help articles add `TechArticle` + `BreadcrumbList`. Support adds `FAQPage`.

<<<<<<< HEAD
### 17.1 Analytics

`BaseHead` renders `<script defer data-domain data-api src>` from `ANALYTICS` (via `plausibleScript()`, `src/lib/analytics.ts`) on every page except NotesLayout’s. The bundle (`outbound-links.file-downloads.tagged-events`) counts page views, outbound link clicks and file downloads, plus these tagged events, emitted as `plausible-event-*` CSS classes only when `ANALYTICS.provider === 'plausible'`:

| Event | Element | Props |
|---|---|---|
| `Download` | Real downloads only: the released-state “Download for Mac” DMG link (`DownloadCta`) and each DMG/Zip link on `/releases` (`ReleaseArticle`) | `location` (`hero`, `closing`, `releases`), `channel`, `version`, `file` (`dmg`, `zip`) |
| `Join Waitlist` | The Join the Waitlist `<form>` (`WaitlistForm`), sent on submit; never the email address | `location` (`hero`, `closing`) |
| `Press Kit Download` | The press-kit zip on `/press` | none |
| `Copy brew command` | `CommandBox` Copy for `brew …` commands | none |
| `Copy press text` | `PressCopyButton` | none |

The Nav pill (“Get the Beta” / “Download”) and the launch banner only scroll to `/#download`, so they are never `Download` events.
=======
`make check-schema` (CI: “Validate JSON-LD”, after the build) checks every `application/ld+json` block in `dist/`: it parses (object, array or `@graph`), `@context` is `https://schema.org`, the `@type` is one of SoftwareApplication, TechArticle, HowTo, FAQPage, Organization or BreadcrumbList, and that type’s required fields are present, including nested Offer, Organization/Person, ListItem and Question/Answer, ISO dates, absolute URLs, a TechArticle headline of at most 110 characters and FAQ answers without HTML. `/` must carry SoftwareApplication, `/support/` FAQPage and every `/help/<slug>/` TechArticle + BreadcrumbList; it fails if `/` or `/support/` wasn’t built. A nested author or publisher Organization needs a name; its `url` is checked only when present (Google doesn’t require it, though the site always emits it).
>>>>>>> 5d61492 (Validate JSON-LD structured data in CI (#34))

---

## 18. Accessibility

- WCAG 2.2 AA. Text contrast ≥ 4.5:1 (≥ 3:1 for large text and UI boundaries) in both schemes, including text on the blue bands (measured on the lightest point of the gradient, ignoring the grid lines), on the nav over paper, and on every paper surface (`bg`, `bg-alt`, `surface`, `tint`).
- axe reports no violations in light **and** dark mode (Lighthouse only runs light).
- Skip link, landmarks (`header`, `nav`, `main`, `footer`), one `h1` per page, ordered headings.
- Every control works by keyboard with a visible focus ring (`:focus-visible`, accent outline, never removed).
- Status dots and badges always carry text. Beta/Stable badges aren’t colour-only; asides carry the words Note, Important or Tip.
- The screenshot pins are `aria-hidden`; their meaning is in the `<ol>` legend. Drawing labels and the hero, press and 404 drawings are `aria-hidden` (R5.5).
- Example rows in “How Stewed decides” expose their checkbox state as text (“Selected” / “Not selected”).
- Screenshots have alt text describing what’s shown; decorative images and the grid are `alt=""`/`aria-hidden`.
- `<kbd>` glyph sequences have an accessible name, e.g. “Option Command B” for ⌥⌘B. The `Kbd` component gives it as visually hidden text beside `aria-hidden` glyphs, because axe reports `aria-label` on a `<kbd>` (a generic element) as prohibited.
- Links inside running text (`.prose`) are underlined, not colour-only (WCAG 1.4.1; axe `link-in-text-block`). The red link colour alone is 1.9:1 against body text.
- Copy buttons announce “Copied” through a live region.
- Respect `prefers-reduced-motion` (no transitions or smooth scrolling when set) and `prefers-reduced-transparency` (opaque nav, R5.2).
- No layout breaks at 200% zoom; no horizontal scroll at 390 or 320 px.

---

## 19. Performance and Lighthouse

- Budget, asserted in `lighthouserc.json` as errors: **Accessibility ≥ 0.95, Performance ≥ 0.9, SEO ≥ 0.95, Best Practices ≥ 0.95** (atleast.app’s, with mistico.dev’s stricter SEO and Best Practices), with atleast.app’s PWA/CSP audits turned off.
- `collect.staticDistDir: "./dist"`, `numberOfRuns: 3`, `maxAutodiscoverUrls: 0`: every page Lighthouse discovers in `dist/`, so new help and release pages are covered without a list. (Its discovery skips folders with dots in the name, so the `/releases/v…/` pages aren’t audited.) CI audits both **mobile** (Lighthouse default) and **desktop** (`--collect.settings.preset=desktop`) in parallel against the same budgets.
- `/404.html` is exempt from the SEO budget (an `assertMatrix` entry): it’s `noindex` on purpose (§16), which fails Lighthouse’s `is-crawlable` audit.
- Images: screenshots as WebP/AVIF via Astro `<Image>`/`<Picture>` with `width`/`height`, lazy below the fold; the hero screenshot `fetchpriority="high"`.
- No web fonts; total JS per page under 10 KB.
- One `backdrop-filter` per page (the nav, R5.2); no large blurs, blooms or glass. The closing CTA’s glow is a single `radial-gradient`.

---

## 20. CI and deploy

### 20.1 Requirements

- **R20.1** Every PR (any base branch, so stacked PRs get checks) runs: install, `make test`, `make build`, `make check-links`, `make check-schema`, `make check-csp`, and Lighthouse.
- **R20.2** A push to `main` builds, checks, publishes the staged Releases that `releases.json` lists (§21, R21.3), and deploys to GitHub Pages. Nothing else deploys or publishes a Release.
- **R20.3** The deploy refuses placeholder data (R4.2).
- **R20.4** No Claude/agent workflows.
- **R20.5** The workflows need no secrets except the optional `LHCI_GITHUB_APP_TOKEN`. Publishing staged Releases uses the workflow’s own `GITHUB_TOKEN` (`contents: write`, in that job only).

### 20.2 Workflows *(non-normative; copy atleast.app’s)*

- `.github/workflows/deploy.yml`: on `push: [main]`, `pull_request` (all branches), `workflow_dispatch`. Permissions `contents: read, pages: write, id-token: write`; concurrency group `pages`, `cancel-in-progress: false` for pushes; PR runs get a group per branch (`pr-<head_ref>`, cancelling superseded runs), because in one shared group GitHub cancels all but the newest pending run and parallel stacked PRs would lose their checks. Job `build`: checkout, `actions/setup-node@v7` with Node 24 and npm cache, `npm ci`, `npm test`, `npm run build`, `npm run check:links`, `npm run check:schema`, `npm run check:csp`; on `main` only, `node scripts/check-deploy-ready.js` (R4.2), then `actions/upload-pages-artifact@v5` with `./dist`. Job `publish-releases` (main only, after `build`, `contents: write`): `node scripts/publish-staged-releases.js`, which publishes every draft Release whose tag `releases.json` lists and fails if an entry has no Release at all. Job `deploy` (main only, after both): `actions/deploy-pages@v5`, environment `github-pages`.
- `.github/workflows/lighthouse.yml`: on `pull_request` (all branches) only, with a per-branch concurrency group that cancels superseded runs; parallel `mobile` and `desktop` matrix legs build, run `npm run lighthouse` / `npm run lighthouse:desktop`, and upload `.lighthouseci/` as separate artifacts (`lighthouse-results-mobile`, `lighthouse-results-desktop`).
- No `lfs: true` unless LFS is adopted.

### 20.3 Link check

`scripts/check-links.js`, adapted from atleast.app’s:

- Walks `dist/**/*.html`, collects every `href`/`src` starting with `/`, and fails if the target has no file in `dist/`.
- Also checks fragments on internal links (`/help/runtime-status#cant-delete` needs an element with that `id`).
- Also checks that every path in `APP_HELP_URLS` resolves, with its fragment (§9.1). (Read the list from `src/config.ts` with a regex, or keep a mirrored `scripts/app-help-urls.json` and a unit test that the two match.)
- Checks that `dist/appcast.xml` exists and every `/releases/{tag}` it links to exists.
- `scripts/check-links.allow` for temporary exceptions (one per line). The app help URLs can never be allow-listed.

`scripts/check-deploy-ready.js` fails if `releases.json` has `"sample": true` or `DOWNLOAD_HOSTS` contains `downloads.example.invalid`.

### 20.4 GitHub Pages and DNS

`public/CNAME` = `stewed.app`. Pages source: GitHub Actions. DNS and enabling Pages are a maintainer task at go-live (apex `A`/`AAAA` records to GitHub Pages, `www` `CNAME` to `brightdigit.github.io`, Enforce HTTPS).

---

## 21. Integration contract with Stewed’s release CI

Revised 2026-11-27 with the app SPEC’s §10.1 rules 1, 2 and 6: Stewed’s release CI **stages** every build, and the maintainer’s merge here **publishes** it. Nothing reaches users without that merge. That’s the control, because brightdigit/Stewed stays private on GitHub’s Free plan, where its release secrets can’t be limited to its `main`.

### 21.1 Requirements

- **R21.1** For **every** build, beta and stable, Stewed’s release job **stages** it here:
  - a **draft** GitHub Release on this repo, tagged with the build’s tag (`vX.Y.Z-beta.N` or `vX.Y.Z`, a pre-release for betas), with the DMG and zip attached;
  - a **staging PR** against `main` that adds the build’s entry to `src/data/releases.json`. The PR body names the version, build, channel, the Stewed commit and the release workflow run.
  The Homebrew cask is stable-only and gets its own PR on `brightdigit/homebrew-tap`.
- **R21.2** The staging PR changes only `src/data/releases.json`. The site derives the appcast, `/releases` and the CTA from it; the homepage CTA follows the derived state (§7), so a beta never replaces a stable download button.
- **R21.3** **The maintainer publishes a build by merging its staging PR.** The deploy on `main` then publishes every draft Release that `releases.json` lists, and only then deploys Pages (§20). The appcast therefore never points at a draft’s assets, and an entry with no Release fails the deploy, leaving the previous site live. Download URLs in the entry are the Release’s final asset URLs (`https://github.com/brightdigit/stewed.app/releases/download/{tag}/{file}`), which work once the draft is published.
- **R21.4** `main` has a **ruleset**: changes go through a PR, the site build is a required check, and there are **no bypass actors**. In particular, the CI release GitHub App can open PRs and create draft Releases but can’t push to `main`, so neither the release job nor anything holding its credentials can publish.
- **R21.5** Idempotent per `build`: re-running for a build (app SPEC case C, `republish_tag`) reuses its draft Release and updates its open staging PR, and never removes or changes other entries.
- **R21.6** The entry passes §6.2 validation in the staging PR’s own checks, before anyone merges it.
- **R21.7** Several builds can be staged at once (for example two merges into Stewed’s `main` before a review). Merge the newest and close the others. A closed staging PR leaves its draft Release unpublished; delete the draft by hand. Its build number is never reused (app SPEC §10.1 rule 3).
- **R21.8** Schema changes are coordinated: a PR here that changes §6.2 links an issue in brightdigit/Stewed, and vice versa.

### 21.2 Mechanism *(non-normative)*

- Identity: the **CI release GitHub App**, installed here with `contents: write` and `pull_requests: write`. Never a bypass actor on `main`. Never a PAT.
- Draft Release: create it (or reuse the existing draft for the tag), upload `Stewed-{version}.dmg` and `Stewed-{version}.zip`, and mark betas as pre-releases. The tag is created when the Release is published, on `main`’s head at that moment; it’s only a label here, and the source tag is Stewed’s.
- Staging PR: branch `release/{tag}` from `main`; read `releases.json`; drop any entry with the same `build`; insert the new entry; write it back sorted by `build` descending, 2-space indent, trailing newline; if the file still says `"sample": true`, set it to `false` and remove sample entries (first real release); commit as “Release {tag} (build {build})”; open or update the PR titled the same.
- `zip.edSignature` and `zip.length` come from Sparkle’s `sign_update` output for the exact zip uploaded; `minimumSystemVersion` from the built app’s `LSMinimumSystemVersion`; `notes` from the app’s What to Test (betas) or What’s New (stables).
- After the merge, `deploy.yml` runs `scripts/publish-staged-releases.js`, then deploys. The maintainer can download the draft’s DMG before merging to try the build.

### 21.3 The app side

The app must ship with `SUFeedURL = https://stewed.app/appcast.xml`, keep `SUEnableSystemProfiling` off, and link its Help buttons to §9.1. These are tracked as issues in brightdigit/Stewed.

---

## 22. QA checklist

Run before a PR leaves draft, and fully in the Wave 2 QA issue:

- [ ] `make install && make test && make build && make check-links && make check-schema && make check-csp` pass locally and in CI.
- [ ] `make lighthouse` meets §19 on every listed URL.
- [ ] Each page’s Playwright screenshot (1440 light, 1440 dark, 390 light, 390 dark; home also 1440 × 900 and 1280 × 800 first screens) is compared with its design PNG; differences are intended (§5.6) or fixed. Screenshots are in the PR.
- [ ] **Fold (R10.1):** measure with Playwright at 1440 × 900 (download button bottom ≤ 640 px, screenshot top ≤ 760 px), 1280 × 800 (download button fully visible) and 390 × 844 (download button visible). Put the numbers in the PR.
- [ ] **Blue moments (R5.1):** on the home page only the hero, “How Stewed decides” and the closing CTA are blue; other pages have at most a header band; prose is on paper.
- [ ] **One blur (R5.2):** `backdrop-filter` appears only on the nav (`grep -o 'backdrop-filter' dist/_astro/*.css` and check the selector). With reduced transparency, the nav is opaque.
- [ ] **Nothing fake (R5.4):** no window chrome, console, code snippet or glass; pins don’t cover app UI; the delete sheet is the N = 0 image everywhere.
- [ ] axe passes in light and dark on every page Lighthouse audits.
- [ ] With the sample data: beta state everywhere (banner, “Get the Beta”, Download the Beta 1.0.0 beta 2, Include beta updates note, no brew command).
- [ ] With test fixtures swapped in locally: `released` state (stable button, brew command, “Latest beta” link only when a newer beta exists) and `comingSoon` (chip, disabled button, no Download nav pill, empty `/releases`, empty but valid appcast).
- [ ] `/appcast.xml` is valid XML, newest build first, betas have `sparkle:channel` beta, stable items don’t, enclosure has url/length/type/edSignature, every `releaseNotesLink` page exists.
- [ ] Every `APP_HELP_URLS` path loads, including `#cant-delete`.
- [ ] `REPO_PUBLIC = false`: no link to the private repos anywhere in `dist/` (`grep -r 'github.com/brightdigit/Stewed\|github.com/brightdigit/stewed.app' dist` finds nothing). `true`: the gated links appear.
- [ ] Privacy page matches §11 and names the configured download host.
- [ ] No page claims out-of-scope features (app SPEC §6) or contradicts the delete rules (Cancel default, every delete confirms, shared simulators kept).
- [ ] Copy rules: curly quotes, `…`, `▸`, `<kbd>` glyphs; no straight quotes in rendered prose.
- [ ] Keyboard-only pass: skip link, nav `<details>` menu, FAQ, filter, copy buttons; visible focus.
- [ ] VoiceOver (Safari) pass on home, a help article and releases.
- [ ] Mobile 390 and 320: no horizontal scroll; nav menu works without JS.
- [ ] System fonts only: no `@font-face`, no font files in `dist/`, and the mockups’ `RENDER-ONLY` block isn’t copied.
- [ ] JS disabled: everything readable; commands selectable; releases list shows all.
- [ ] `public/CNAME` is `stewed.app`; sitemap and robots present; OG tags render (check with a card validator after go-live).

---

## 23. Non-goals (v1)

- Analytics, ads or crash reporting in the app. Cookies of any kind. (The website uses cookie-free Plausible, §17.1.)
- Help search (no Pagefind).
- Localisation (English only).
- SEO article collections or a blog.
- Email capture, newsletters, forms, accounts or any backend, except the home page’s Join the Waitlist form, which posts to BrightDigit’s Buttondown (§7.3, R11.1). No second (newsletter) form.
- Hosting the binaries on the Pages site itself. They’re Release assets on this repo (§2), not files in `dist/`.
- Sparkle delta updates, critical updates, phased rollouts or informational updates.
- A Mac App Store badge (Stewed isn’t on the App Store).
- A theme toggle (system appearance only).
- Describing app features outside the app SPEC’s v1 scope.

---

## 24. Open questions

Resolved since the design README: binary host (GitHub Release assets on this repo, 2026-11-26); Homebrew tap (`brightdigit/homebrew-tap`, `brightdigit/tap/stewed`); appcast host (this site); emails (`support@stewed.app` only, no `press@`); analytics (cookie-free Plausible on the website only, approved 2026-12-10); Sparkle system profiling (off); terms (plain-language, BrightDigit, LLC, Michigan; reviewed in the PR); help search (dropped in v1).

Still open. None of them blocks the build; the site’s design doesn’t depend on the answers:

1. ~~`DOWNLOAD_HOSTS` for GitHub Release assets~~ Resolved (#38): `DOWNLOAD_HOSTS` lists GitHub (`github.com`, `release-assets.githubusercontent.com`, `objects.githubusercontent.com`) with GitHub’s privacy statement; the sample host stays until `#26` replaces the sample data.
2. **Delete-sheet simulator count.** The site now uses an N = 0 re-render with the checkbox hidden (§5.6.10). The app’s own mockup source and SPEC §4.2’s success message still need the fix (issue in brightdigit/Stewed); re-render from the fixed source when it lands. Also wanted from the real-assets issue: a `simulators-dark` screenshot (the Simulators image is light in dark mode).
3. ~~Coming-soon CTA destination~~ Resolved: the coming-soon state shows the Join the Waitlist form beside the disabled button (§7.3), 2026-12-10.
4. **Trademark note.** Is a “Stewed and the Stewed icon are trademarks of BrightDigit” line wanted in the footer, or only in the terms?
5. ~~Release-notes source~~ Resolved: What to Test for betas, What’s New for stables (§21.2).
6. **Feed length.** The appcast lists every release. If it grows large, should it keep only the newest N per channel? (It must always keep the newest of each channel.)
7. **`/help/install` in the app.** The app has no button for it yet. Should Settings ▸ Include beta updates or the About window link to it?
