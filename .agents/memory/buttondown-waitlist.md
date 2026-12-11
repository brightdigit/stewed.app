# Buttondown waitlist form (the site's only email form)

Decided 2026-12-10 (issue #41, PR #53 reworked): one email form, not two. #53 first added a separate `NewsletterForm` (tag `stewed`) next to the waitlist; the maintainer dropped it.

- **Config:** `BETA_SIGNUP` in `src/config.ts`: `action` (Buttondown `embed-subscribe/brightdigit`), `tags: ['stewed', 'stewed-beta-261210']`, `serviceName`, `privacyUrl`. No `NEWSLETTER` switch, no `NEWS_URL`.
- **Markup:** `src/components/WaitlistForm.astro`, rendered only by `DownloadCta` (styles live there). Plain POST, one hidden `tag` input per tag (Buttondown accepts repeated `tag`), hidden `embed=1` (Buttondown's embed-form convention), email field, “Join the Waitlist”. No JS, no `target`.
- **States (`src/lib/home.ts`):** beta → the form is the primary; comingSoon → disabled “Not available yet” plus the form as `beside` (`kind: 'betaSignup'`), replacing the old “Follow BrightDigit for news” link; released → no form.
- **Privacy:** sign-ups join BrightDigit's whole newsletter, so never write “only release news”. `privacy.mdx` renders the service, policy link and `tagList(BETA_SIGNUP.tags)` from config; `assertPrivacyDescribesSignup` (`src/lib/legal.ts`, called in `src/pages/privacy.astro`) fails the build if those references are missing or a tag is typed by hand.
- **CSP (#50):** `form-action` allows `new URL(BETA_SIGNUP.action).origin`; keep the action on `buttondown.com` or update `src/lib/csp.ts`.
- **Buttondown side (maintainer):** the `stewed` and `stewed-beta-261210` tags must exist on the `brightdigit` account.
