# releases.json and the appcast

Decided 2026-10-31 (WEBSITE.md §6–8, §21).

- stewed.app hosts Stewed’s Sparkle feed at `https://stewed.app/appcast.xml`. Every shipped build bakes that URL into `SUFeedURL`, so it can never move.
- Stewed’s release job (the CI release GitHub App) appends one entry to `src/data/releases.json` for **every** build, beta and stable. That replaces app SPEC §10.2 steps 7 (appcast) and 9 (website link, previously stable-only). The Homebrew cask stays stable-only.
- The site derives everything from that file: the release state (`comingSoon` / `beta` / `released`), the download CTA, `/releases`, `/releases/<tag>/` (Sparkle release-notes pages) and the appcast. Beta items get `<sparkle:channel>beta</sparkle:channel>`.
- The homepage CTA follows the derived state, so a new beta never replaces the stable download button.
- Download URLs are opaque `https` URLs. The binary host is undecided (2026-10-31 correction): never build URLs from a GitHub pattern. Hostnames must be listed in `DOWNLOAD_HOSTS` so the privacy page names the real host.
- The committed data is fake beta-only sample data (`"sample": true`, host `downloads.example.invalid`). The deploy job refuses it, so the first real release must land before go-live.
- An invalid entry fails the site build, which leaves the previous Pages deployment (and appcast) live.
