// Every site switch and constant (WEBSITE.md §4). Nothing else hard-codes these
// values. Each entry says who changes it and when.
//
// scripts/check-links.js and scripts/check-deploy-ready.js read APP_HELP_URLS and
// DOWNLOAD_HOSTS from this file's text, so keep both as plain literals.

// The app's name. Change only if the app is renamed (maintainer).
export const APP_NAME = 'Stewed';
export const SITE_URL = 'https://stewed.app';
export const APP_REPO_URL = 'https://github.com/brightdigit/Stewed';
export const SITE_REPO_URL = 'https://github.com/brightdigit/stewed.app';
// Where the GitHub Releases (and their DMG/zip assets) live: this site's repo, not
// the app's (WEBSITE.md §2, decided 2026-11-26). Used for the "On GitHub" links.
export const RELEASES_REPO_URL = SITE_REPO_URL;

// Flip to true at go-live, when brightdigit/Stewed is public (maintainer issue).
// While false, every GitHub link (nav, footer, "Report an issue", "Suggest an edit",
// "All releases on GitHub", per-release "On GitHub") is omitted, and open-source copy
// reads "MIT licensed, source coming soon."
export const REPO_PUBLIC: boolean = false;

export const SUPPORT_EMAIL = 'support@stewed.app'; // also the press contact

export const COMPANY_NAME = 'BrightDigit';
export const COMPANY_LEGAL_NAME = 'BrightDigit, LLC';
export const COMPANY_URL = 'https://brightdigit.com';
export const COPYRIGHT_YEAR = '2026';
export const MIN_MACOS = '27'; // display; appcast uses releases.json

export const MIT_LICENSE_URL = 'https://opensource.org/license/mit';

// The site is hosted on GitHub Pages; the privacy page links GitHub's statement (§11).
export const GITHUB_PRIVACY_URL =
  'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement';

export const HOMEBREW = {
  tap: 'brightdigit/homebrew-tap',
  install: 'brew install --cask brightdigit/tap/stewed',
  upgrade: 'brew upgrade --cask stewed',
  uninstall: 'brew uninstall --cask stewed',
} as const;

// The site's one email form, “Join the Waitlist” (WEBSITE.md §7.3): a plain HTML POST
// to BrightDigit's Buttondown newsletter, with one hidden `tag` input per entry in
// `tags` so Stewed sign-ups can be found. No script. The privacy page renders the
// service name and the tags from here (R11.7), and the CSP allows the action's origin.
export const BETA_SIGNUP: {
  readonly action: string;
  readonly tags: readonly string[];
  readonly serviceName: string;
  readonly privacyUrl: string;
} = {
  action: 'https://buttondown.com/api/emails/embed-subscribe/brightdigit',
  tags: ['stewed', 'stewed-beta-261210'],
  serviceName: 'Buttondown',
  privacyUrl: 'https://buttondown.com/legal/privacy',
};

// Website analytics: cookie-free Plausible (WEBSITE.md §4, R11.1). `provider` is the one
// switch: null removes the script, every tagged-event class and the CSP allowances.
// Site only: never in the app, on /appcast.xml or on Sparkle's /releases/{tag}/ notes
// pages (NotesLayout). Changing it changes src/content/legal/privacy.mdx in the same PR
// (R11.7; the build fails otherwise). The CSP derives Plausible's origins from
// `scriptSrc` and `eventEndpoint` (src/lib/csp.ts), so they're never typed twice.
export const ANALYTICS: {
  provider: null | 'plausible';
  domain: string;
  scriptSrc: string;
  eventEndpoint: string;
} = {
  provider: 'plausible',
  domain: 'stewed.app',
  scriptSrc: 'https://plausible.io/js/script.outbound-links.file-downloads.tagged-events.js',
  eventEndpoint: 'https://plausible.io/api/event',
};

// Hosts that serve the DMG/zip files: GitHub Release assets on brightdigit/stewed.app
// (decided 2026-11-26, WEBSITE.md §2). Asset URLs are github.com/…/releases/download/…
// and redirect to GitHub's asset hosts, so all three are listed. Every download URL in
// releases.json must use one of these hostnames, so the privacy page always names the
// real download host. The sample host goes when the sample data does (#26). Until then
// the deploy build hides both (HIDE_SAMPLE_RELEASES=1), and the deploy job refuses the
// host with real data.
export const DOWNLOAD_HOSTS: ReadonlyArray<{
  name: string; // shown on the privacy page, e.g. "GitHub"
  hostnames: string[]; // exact hostnames used in releases.json URLs
  privacyUrl: string | null;
}> = [
  {
    name: 'GitHub',
    hostnames: ['github.com', 'release-assets.githubusercontent.com', 'objects.githubusercontent.com'],
    privacyUrl: 'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement',
  },
  { name: 'Sample download host', hostnames: ['downloads.example.invalid'], privacyUrl: null },
];

// The app's hard-coded help URLs (§9.1). check-links fails if any is missing, and
// they can't be allow-listed. Never remove one; rename only with a redirect page.
export const APP_HELP_URLS = [
  '/help',
  '/help/deleting-runtimes',
  '/help/simctl',
  '/help/simctl-errors',
  '/help/xcode',
  '/help/release-data',
  '/help/runtime-status',
  '/help/runtime-status#cant-delete',
  '/help/simulators',
  '/help/install',
  '/help/keyboard-shortcuts',
  '/help/copy-and-export',
] as const;

// Primary navigation (Nav, §5.3). GitHub and the CTA pill are added by Nav itself.
export const NAV_LINKS = [
  { href: '/help', label: 'Help' },
  { href: '/releases', label: 'Releases' },
  { href: '/press', label: 'Press' },
  { href: '/support', label: 'Support' },
] as const;

// Footer link row (§5.4). GitHub (REPO_PUBLIC only) and brightdigit.com are added by Footer.
export const FOOTER_LINKS = [
  { href: '/help', label: 'Help' },
  { href: '/releases', label: 'Release Notes' },
  { href: '/press', label: 'Press Kit' },
  { href: '/support', label: 'Support' },
  { href: '/privacy', label: 'Privacy Policy' },
  { href: '/terms', label: 'Terms of Use' },
] as const;
