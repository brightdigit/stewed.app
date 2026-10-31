# Go-live plan

Agreed 2026-10-31.

- The site launches in the beta state on GitHub Pages at `stewed.app` (`public/CNAME`).
- At go-live, brightdigit/stewed.app and brightdigit/Stewed both become public, and `REPO_PUBLIC` in `src/config.ts` flips to `true` (it gates every GitHub link).
- The maintainer enables Pages (source: GitHub Actions), sets DNS (apex A/AAAA to GitHub Pages, `www` CNAME), turns on Enforce HTTPS, and installs the CI release GitHub App on this repo.
- Before the first deploy: decide the binary host and set `DOWNLOAD_HOSTS`, and replace the sample `releases.json` with a real release (the deploy job refuses sample data).
- After deploy: confirm `https://stewed.app/appcast.xml` loads and matches the app’s `SUFeedURL`, and every app help URL loads.
- `v0.26.1101` merges into `main` to go live; the maintainer merges, agents never do.
