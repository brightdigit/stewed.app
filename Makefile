# The front door (WEBSITE.md §3.3). Uses `mise exec -- npm` so the Node pinned in
# .mise.toml is used; falls back to the npm on PATH when mise isn't installed
# (for example in a container that already has Node).
ifneq ($(shell command -v mise 2>/dev/null),)
NPM := mise exec -- npm
else
NPM := npm
endif

.PHONY: install dev build preview test check check-links check-deploy lighthouse generate-favicons clean

install:
	SHARP_IGNORE_GLOBAL_LIBVIPS=1 $(NPM) ci

dev:
	$(NPM) run dev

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

# Refuses placeholder release data and download hosts (runs on main in CI).
check-deploy:
	$(NPM) run check:deploy

# After `make build`.
lighthouse:
	$(NPM) run lighthouse

# Regenerate favicons, the apple-touch icon, press icons and og.png from the real
# Icon Composer exports in src/assets/icons/ and src/assets/og-image.png.
generate-favicons:
	$(NPM) run generate:favicons -- --force

clean:
	rm -rf dist .astro .lighthouseci
