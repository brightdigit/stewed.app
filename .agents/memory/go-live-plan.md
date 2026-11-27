# Go-live plan

Agreed 2026-10-31.

- The site launches in the beta state on GitHub Pages at `stewed.app` (`public/CNAME`).
- At go-live (the first beta), brightdigit/stewed.app becomes public with Pages. brightdigit/Stewed stays private for as long as possible (2026-11-27), so `REPO_PUBLIC` in `src/config.ts` stays `false` (it gates every GitHub link) until Stewed goes public.
- The maintainer enables Pages (source: GitHub Actions), sets DNS (apex A/AAAA to GitHub Pages, `www` CNAME), turns on Enforce HTTPS, adds the `main` ruleset (PR required, site build required, no bypass actors), and installs the CI release GitHub App on this repo (`contents` + `pull_requests`, not a bypass actor).
- Before the first deploy: set `DOWNLOAD_HOSTS` for GitHub Release assets (#25; host decided 2026-11-26), and merge the first real staging PR, which replaces the sample `releases.json` (the deploy job refuses sample data).
- After deploy: confirm `https://stewed.app/appcast.xml` loads and matches the app’s `SUFeedURL`, and every app help URL loads.
- `v0.26.1101` merges into `main` to go live; the maintainer merges, agents never do.
