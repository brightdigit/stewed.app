# Plausible website analytics

Approved by the maintainer 2026-12-10 (issue #37, PR #52), reversing 2026-10-31’s “no analytics on the site for now”.

- **Switch:** `ANALYTICS.provider` in `src/config.ts` (`'plausible'` or `null`). `scriptSrc` and `eventEndpoint` live there too; the CSP derives Plausible’s origins from them (`analyticsCspOrigins()` in `src/lib/analytics.ts`), so no Plausible URL is typed anywhere else.
- **Scope:** website only. NotesLayout passes `analytics={false}`, so `/releases/{tag}/` (Sparkle’s notes pages) never loads the script; `/appcast.xml` is XML. The app has no analytics.
- **Events:** see WEBSITE.md §17.1. Only real DMG/zip links are `Download`; the Nav pill and banner just scroll to the form. The waitlist form is `Join Waitlist` via tagged-events classes on the `<form>` (Plausible intercepts submit, sends, then submits), so no inline JS and `make check-csp` passes. Press kit zip is `Press Kit Download`.
- **Privacy guard:** `assertPrivacyMatchesAnalytics(provider, privacyBody)` checks the “This website” section of `privacy.mdx` (names Plausible and uses `PLAUSIBLE_DATA_POLICY_URL` when on; says “no analytics” when off) and fails on “don’t collect any” (the waitlist collects emails).
- **Maintainer prerequisite:** add `stewed.app` to BrightDigit’s Plausible account and create goals for the event names before expecting data.
