# The front door (WEBSITE.md §3.3). Uses `mise exec -- npm` so the Node pinned in
# .mise.toml is used; falls back to the npm on PATH when mise isn't installed
# (for example in a container that already has Node).
ifneq ($(shell command -v mise 2>/dev/null),)
NPM := mise exec -- npm
else
NPM := npm
endif

PORT ?=

.PHONY: install dev build preview test check check-links check-schema check-csp check-deploy lighthouse lighthouse-desktop generate-favicons clean

install:
	SHARP_IGNORE_GLOBAL_LIBVIPS=1 $(NPM) ci

dev:
	$(NPM) run dev $(if $(PORT),-- --port $(PORT))

# astro check (strict TypeScript) + astro build into dist/.
build:
	$(NPM) run build

preview:
	$(NPM) run preview

test:
	$(NPM) test

# Type-check only (also part of `make build`).
check:
	$(NPM) run check

# After `make build`: internal links, fragments and the app's help URLs.
check-links:
	$(NPM) run check:links

# After `make build`: JSON-LD on every page (types and required fields).
check-schema:
	$(NPM) run check:schema

# After `make build`: every page's forms, scripts and styles are allowed by its CSP.
check-csp:
	$(NPM) run check:csp

# Builds as main's deploy does (sample release data hidden), then refuses placeholder
# release data and download hosts (runs on main in CI).
check-deploy:
	HIDE_SAMPLE_RELEASES=1 $(NPM) run build
	$(NPM) run check:deploy

# After `make build` (mobile emulation, Lighthouse default).
lighthouse:
	$(NPM) run lighthouse

# After `make build` (desktop emulation).
lighthouse-desktop:
	$(NPM) run lighthouse:desktop

# Regenerate favicons, the apple-touch icon and og.png from
# src/assets/app/app-icon/icon-1024.png and src/assets/og-image.png. Run after
# re-copying src/assets/app/ from brightdigit/Stewed's Marketing/Web/.
generate-favicons:
	$(NPM) run generate:favicons -- --force

clean:
	rm -rf dist .astro .lighthouseci
