// Press-kit copy and the zip's README (WEBSITE.md §15). Plain JavaScript so both
// the /press page and scripts/generate-press-kit-zip.js (plain Node, no TypeScript)
// read the same text. Pure: no file-system access. Tested in press-kit.test.js.

/** The short description, as designed. */
export const PRESS_SHORT_DESCRIPTION =
  'Stewed is a free, open-source Mac app that safely deletes old beta simulator runtimes.';

/** The long description, one string per paragraph, as designed. */
export const PRESS_LONG_DESCRIPTION = [
  'Every Xcode beta leaves simulator runtimes behind, and each one can take several gigabytes. Stewed lists the runtimes and simulators on your Mac, and shows which betas are superseded: a newer beta or the final of the same version is already installed.',
  'One shortcut selects exactly those betas. Every delete is confirmed, with Cancel as the default, and simulators that only those runtimes could run can go with them. Stewed is a native SwiftUI app by BrightDigit, free and MIT licensed.',
];

/** The six key features, as designed. */
export const PRESS_FEATURES = [
  {
    title: 'Superseded beta detection',
    body: 'Based only on what’s installed on your Mac, never on release data alone.',
  },
  { title: 'Confirmed deletes', body: 'Every delete asks first, with Cancel as the default button.' },
  { title: 'Runtimes and simulators', body: 'Sizes, statuses and the simulators each runtime runs.' },
  { title: 'Copy and export', body: 'Copy rows, drag them out, or export CSV or JSON.' },
  {
    title: 'Always current',
    body: 'Notices new runtimes on its own, with release data from a public CloudKit database.',
  },
  { title: 'Free and open source', body: 'MIT licensed, built with SwiftUI.' },
];

// App assets come from brightdigit/Stewed's `make web-assets` (Marketing/Web/), copied
// by hand into src/assets/app/ with the script's file names unchanged. Every press
// download is the file at the same relative path: src/assets/app/<path> is published
// as /press/<path> by scripts/generate-press-kit-zip.js (public/press/ is gitignored).

/** App icon sizes offered for download, largest first. Files: app-icon/icon-{size}.png. */
export const PRESS_ICON_SIZES = [1024, 512, 128];

/** Path (under public/) of the Default icon PNG at `size`. */
export function pressIconPath(size) {
  return `/press/app-icon/icon-${size}.png`;
}

/**
 * The six Icon Composer appearances (WEBSITE.md §15), shown as tiles on /press and
 * included in the zip at 1024 px. `name` is the app script's file name stem
 * (app-icon/{name}-{size}.png); `dark` picks the tile.
 */
export const PRESS_ICON_APPEARANCES = [
  { name: 'icon', label: 'Default', dark: false },
  { name: 'icon-dark', label: 'Dark', dark: true },
  { name: 'icon-clear-light', label: 'Clear light', dark: false },
  { name: 'icon-clear-dark', label: 'Clear dark', dark: true },
  { name: 'icon-tinted-light', label: 'Tinted light', dark: false },
  { name: 'icon-tinted-dark', label: 'Tinted dark', dark: true },
];

/** Path (under public/) of one appearance's 1024 px PNG. */
export function pressAppearancePath(appearance) {
  return `/press/app-icon/${appearance.name}-1024.png`;
}

export const PRESS_ICON_NOTE =
  'A pot of stew on a blueprint: things that get cooked up, built, and eventually cleaned up. Please don’t change its colours or crop it. Light, dark, clear and tinted versions come from Icon Composer.';

/**
 * Screenshots, published at /press/screenshots/{file}. `file` is the app script's
 * path under screenshots/. The delete confirmation is the N = 0 sheet (no simulators
 * checkbox, real icon; WEBSITE.md §5.6.10), which the script crops from the window.
 */
export const PRESS_SCREENSHOTS = [
  {
    file: 'light-mode/01-runtimes-main.png',
    label: 'Runtimes, light',
    alt: 'The Stewed window listing simulator runtimes, in light mode.',
    width: 2560,
    height: 1600,
  },
  {
    file: 'dark-mode/01-runtimes-main.png',
    label: 'Runtimes, dark',
    alt: 'The Stewed window listing simulator runtimes, in dark mode.',
    width: 2560,
    height: 1600,
  },
  {
    file: 'light-mode/02-simulators-context-menu.png',
    label: 'Simulators, light',
    alt: 'The Simulators list in Stewed with a context menu open on the selected simulators, in light mode.',
    width: 2560,
    height: 1600,
  },
  {
    file: 'dark-mode/02-simulators-context-menu.png',
    label: 'Simulators, dark',
    alt: 'The Simulators list in Stewed with a context menu open on the selected simulators, in dark mode.',
    width: 2560,
    height: 1600,
  },
  {
    file: 'light-mode/03-delete-confirmation-sheet.png',
    label: 'Delete confirmation',
    alt: 'Stewed’s delete confirmation, listing five beta runtimes with their builds and sizes, with Cancel as the default button.',
    width: 840,
    height: 604,
    sheet: true,
  },
];

/** Path (under public/) of a press screenshot. */
export function pressScreenshotPath(shot) {
  return `/press/screenshots/${shot.file}`;
}

/**
 * Every published press file, as a path relative to both src/assets/app/ (source)
 * and public/press/ (output): the Default icon at each size, the six appearances
 * at 1024 px, and the screenshots.
 */
export function pressFiles() {
  const paths = [
    ...PRESS_ICON_SIZES.map(pressIconPath),
    ...PRESS_ICON_APPEARANCES.map(pressAppearancePath),
    ...PRESS_SCREENSHOTS.map(pressScreenshotPath),
  ].map((path) => path.replace(/^\/press\//, ''));
  return [...new Set(paths)];
}

/** Brand colours, as designed. `hex` is one colour or a gradient's two stops. */
export const PRESS_COLOURS = [
  { name: 'Pot red', hex: ['#C8372D'] },
  { name: 'Lid red', hex: ['#DA4B3E'] },
  { name: 'Rim', hex: ['#8F211B'] },
  { name: 'Blueprint', hex: ['#2468B8', '#164784'] },
];

/** “About the developer”, one string per paragraph (WEBSITE.md §5.6.11). */
export const PRESS_ABOUT = [
  'BrightDigit is an Apple-platform development company run by Leo Dion. It builds apps, Swift packages and tools for developers, and hosts the EmpowerApps Show podcast.',
  'Stewed is built on BrightDigit’s open-source SimulatorServices and SwoopCloudKit packages, with release data synced by SwoopMistKit.',
];

/**
 * The fact-sheet rows that don't depend on releases.json. Release date and latest
 * version are derived on the page (src/lib/press.ts).
 *
 * @param {{ companyName: string, minMacOS: string, siteUrl: string, repoPublic: boolean, appRepoUrl: string }} config
 * @returns {{ label: string, value: string, href?: string }[]}
 */
export function staticFacts({ companyName, minMacOS, siteUrl, repoPublic, appRepoUrl }) {
  const facts = [
    { label: 'Developer', value: companyName },
    { label: 'Founder', value: 'Leo Dion' },
    { label: 'Platform', value: `macOS ${minMacOS} or later` },
    { label: 'Price', value: 'Free' },
    { label: 'License', value: 'MIT, open source' },
    { label: 'Website', value: siteUrl.replace(/^https?:\/\//, ''), href: siteUrl },
  ];
  if (repoPublic) {
    facts.push({ label: 'Source', value: appRepoUrl.replace(/^https?:\/\//, ''), href: appRepoUrl });
  }
  return facts;
}

/** Wrap `text` at `width` columns (words never split). */
export function wrap(text, width = 78) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (line && line.length + 1 + word.length > width) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines.join('\n');
}

function heading(text, underline = '-') {
  return `${text}\n${underline.repeat(text.length)}`;
}

/**
 * The README.txt that goes in the press-kit zip: fact sheet, descriptions,
 * features, colours, about, usage and contact.
 *
 * @param {{ appName: string, companyName: string, minMacOS: string, siteUrl: string,
 *   supportEmail: string, repoPublic: boolean, appRepoUrl: string }} config
 */
export function buildPressReadme(config) {
  const { appName, siteUrl, supportEmail } = config;
  const facts = staticFacts(config);
  const labelWidth = Math.max(...facts.map((f) => f.label.length), 'Release notes'.length) + 2;
  const factLines = facts.map((f) => `${`${f.label}:`.padEnd(labelWidth)}${f.href ?? f.value}`);
  factLines.push(`${'Release notes:'.padEnd(labelWidth)}${siteUrl}/releases`);

  const sections = [
    heading(`${appName} Press Kit`, '='),
    factLines.join('\n'),
    heading('Short description'),
    wrap(PRESS_SHORT_DESCRIPTION),
    heading('Long description'),
    PRESS_LONG_DESCRIPTION.map((p) => wrap(p)).join('\n\n'),
    heading('Key features'),
    PRESS_FEATURES.map((f) => wrap(`- ${f.title}: ${f.body}`, 76).replace(/\n/g, '\n  ')).join('\n'),
    heading('Contents'),
    [
      `app-icon/     App icon PNGs (${PRESS_ICON_SIZES.map((s) => `${s} × ${s}`).join(', ')}), and the`,
      `              ${PRESS_ICON_APPEARANCES.length} Icon Composer appearances at 1024 × 1024:`,
      ...wrap(PRESS_ICON_APPEARANCES.map((a) => a.label.toLowerCase()).join(', '), 62)
        .split('\n')
        .map((line) => `              ${line}`),
      'screenshots/  App screenshots (PNG), in light-mode/ and dark-mode/',
    ].join('\n'),
    heading('App icon'),
    wrap(PRESS_ICON_NOTE),
    heading('Brand colours'),
    PRESS_COLOURS.map((c) => `- ${c.name}: ${c.hex.join(' → ')}`).join('\n'),
    heading('About the developer'),
    PRESS_ABOUT.map((p) => wrap(p)).join('\n\n'),
    heading('Contact'),
    [
      `For press questions, review builds or interviews, email ${supportEmail}.`,
      `Press page: ${siteUrl}/press`,
    ].join('\n'),
  ];
  return `${sections.join('\n\n')}\n`;
}

/**
 * Read a string constant (`export const NAME = '…';`) from a TypeScript source's
 * text. The zip script runs in plain Node, so it can't import src/config.ts.
 */
export function readStringConst(source, name) {
  const match = source.match(new RegExp(`export const ${name}(?:\\s*:\\s*string)?\\s*=\\s*(['"])(.*?)\\1`));
  if (!match) throw new Error(`press-kit — couldn't read ${name} from src/config.ts`);
  return match[2];
}

/** Read a boolean constant (`export const NAME: boolean = false;`) from source text. */
export function readBooleanConst(source, name) {
  const match = source.match(new RegExp(`export const ${name}(?:\\s*:\\s*boolean)?\\s*=\\s*(true|false)\\b`));
  if (!match) throw new Error(`press-kit — couldn't read ${name} from src/config.ts`);
  return match[1] === 'true';
}
