# App assets: generated in brightdigit/Stewed, copied by hand

Recorded 2026-11-24 (brightdigit/Stewed PR #179, issue #178).

- Icons, screenshots and press images are made by `make web-assets` in brightdigit/Stewed (`Scripts/generate-web-assets.sh`, modelled on MonthBar's). It writes `Marketing/Web/`, which is gitignored there.
- Copying them into the site is manual, the same as month.bar does with MonthBar. There's no sync script. Copy the whole folder unchanged:
  `rsync -a --delete --exclude .DS_Store <Stewed checkout>/Marketing/Web/ src/assets/app/`
  then `make generate-favicons` (favicons and apple-touch icon are committed outputs of `app-icon/icon-1024.png`).
- **Use the script's file names** everywhere. Don't rename on copy. Layout: `app-icon/{icon,icon-dark,icon-clear-light,icon-clear-dark,icon-tinted-light,icon-tinted-dark}-{1024,512,256,128}.png`; `screenshots/{light-mode,dark-mode}/{01-runtimes-main,02-simulators-context-menu,03-delete-confirmation,03-delete-confirmation-sheet}.png`.
- Pages import from `src/assets/app/` (astro:assets). Press downloads are `/press/<same path>`: `scripts/generate-press-kit-zip.js` copies `pressFiles()` from `src/lib/press-kit.js` into `public/press/` (gitignored) before zipping. A test fails if a listed file is missing from `src/assets/app/`.
- Icon tint is Xcode blue (ictool hue 0.62, strength 0.75), and the pot is opaque (translucency off), both set in the app repo.
- `04-runtime-menu` isn't generated yet (needs a re-take without personal menu-bar items).
