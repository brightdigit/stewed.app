// Pure helpers for cookie-free Plausible website analytics (issue #37, WEBSITE.md §4,
// §11, §17).
//
// Site only: never used in the Stewed app, on /appcast.xml, or on Sparkle's
// /releases/{tag}/ notes pages (NotesLayout passes analytics={false}). When
// ANALYTICS.provider is null, every helper returns null or [] so no Plausible markup
// is emitted.
//
// Events use Plausible's tagged-events extension: CSS classes on the element
// (`plausible-event-name=…`, `plausible-event-<prop>=…`), so the site needs no inline
// script or on*= handler (CSP, §17).

export interface AnalyticsConfig {
  provider: null | 'plausible';
  domain: string;
  scriptSrc: string;
  eventEndpoint: string;
}

export interface PlausibleScriptAttrs {
  src: string;
  domain: string;
  api: string;
}

/** Where a tagged element sits, sent as the `location` prop. */
export type EventLocation = 'hero' | 'closing' | 'releases';

export interface DownloadEventProps {
  location: EventLocation;
  channel: 'beta' | 'stable';
  version: string;
  file: 'dmg' | 'zip';
}

/** Event names, in one place so the privacy page and the spec can list them. */
export const EVENTS = {
  download: 'Download',
  joinWaitlist: 'Join Waitlist',
  pressKitDownload: 'Press Kit Download',
  copyBrewCommand: 'Copy brew command',
  copyPressText: 'Copy press text',
} as const;

/**
 * Attributes for the Plausible <script> tag in BaseHead, or null when analytics are
 * off in config or suppressed on the current layout (NotesLayout).
 */
export function plausibleScript(config: AnalyticsConfig, enabled = true): PlausibleScriptAttrs | null {
  if (!enabled || config.provider !== 'plausible') return null;
  return { src: config.scriptSrc, domain: config.domain, api: config.eventEndpoint };
}

/**
 * The origins the CSP must allow for analytics: the script's origin (script-src) and
 * the event endpoint's origin (connect-src), both derived from config. Empty when off.
 */
export function analyticsCspOrigins(config: AnalyticsConfig): { script: string[]; connect: string[] } {
  if (config.provider !== 'plausible') return { script: [], connect: [] };
  return { script: [new URL(config.scriptSrc).origin], connect: [new URL(config.eventEndpoint).origin] };
}

/** Plausible's tagged-events extension decodes `+` back into spaces. */
function encodePlausibleValue(value: string): string {
  return value.trim().replace(/\s+/g, '+');
}

/**
 * CSS classes for Plausible's tagged-events script, or an empty array when Plausible
 * is off.
 */
export function plausibleEventClasses(
  config: AnalyticsConfig,
  name: string,
  props: Record<string, string | undefined> = {},
): string[] {
  if (config.provider !== 'plausible') return [];
  const classes = [`plausible-event-name=${encodePlausibleValue(name)}`];
  for (const [key, raw] of Object.entries(props)) {
    if (!raw) continue;
    const encoded = encodePlausibleValue(raw);
    if (encoded) classes.push(`plausible-event-${key}=${encoded}`);
  }
  return classes;
}

/** “Download”: a real DMG or zip link (released-state CTA, /releases entries). */
export function downloadEventClasses(config: AnalyticsConfig, props: DownloadEventProps): string[] {
  return plausibleEventClasses(config, EVENTS.download, { ...props });
}

/** “Join Waitlist”: the Join the Waitlist form, sent when it's submitted. */
export function waitlistEventClasses(config: AnalyticsConfig, location: 'hero' | 'closing'): string[] {
  return plausibleEventClasses(config, EVENTS.joinWaitlist, { location });
}

/** “Press Kit Download”: the press-kit zip on /press. Never counted as a Download. */
export function pressKitEventClasses(config: AnalyticsConfig): string[] {
  return plausibleEventClasses(config, EVENTS.pressKitDownload);
}

/**
 * CommandBox's Copy button: “Copy brew command” for Homebrew commands (`brew …`);
 * other commands (such as `xcodebuild …`) get no event.
 */
export function commandCopyEventClasses(config: AnalyticsConfig, command: string): string[] {
  return command.trimStart().startsWith('brew ') ? plausibleEventClasses(config, EVENTS.copyBrewCommand) : [];
}

/** PressCopyButton: “Copy press text”. */
export function pressCopyEventClasses(config: AnalyticsConfig): string[] {
  return plausibleEventClasses(config, EVENTS.copyPressText);
}
