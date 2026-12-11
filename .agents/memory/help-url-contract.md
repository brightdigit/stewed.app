# Help URL contract

Decided 2026-10-31 (WEBSITE.md §9.1). The paths came from the design README’s proposal and are now final.

- The app’s Help (?) buttons and help states open: `/help`, `/help/deleting-runtimes` (delete confirmation), `/help/simctl` (Can’t Read from simctl, first read failed; added 2026-12-10, #44), `/help/simctl-errors` (simctl failure alert), `/help/xcode` (Xcode Is Required, Settings ▸ Xcode), `/help/release-data` (offline banner), `/help/runtime-status` (+ `#cant-delete` for Bundled with Xcode / Legacy), `/help/simulators`, `/help/install`, `/help/keyboard-shortcuts`, `/help/copy-and-export`. (`/help/icloud` was removed 2026-12-10.)
- They’re listed once in `APP_HELP_URLS` in `src/config.ts`, and `scripts/check-links.js` fails if any path or anchor is missing. They can’t be allow-listed.
- The app adopts them through an issue in brightdigit/Stewed. Until it ships with them, changing a path is cheap; afterwards it needs a redirect page forever.
