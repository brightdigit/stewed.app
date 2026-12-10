import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ANALYTICS } from '../config';
import {
  analyticsCspOrigins,
  commandCopyEventClasses,
  downloadEventClasses,
  EVENTS,
  plausibleEventClasses,
  plausibleScript,
  pressCopyEventClasses,
  pressKitEventClasses,
  waitlistEventClasses,
  type AnalyticsConfig,
} from './analytics';

const URLS = {
  scriptSrc: 'https://plausible.io/js/script.outbound-links.file-downloads.tagged-events.js',
  eventEndpoint: 'https://plausible.io/api/event',
};
const ON: AnalyticsConfig = { provider: 'plausible', domain: 'stewed.app', ...URLS };
const OFF: AnalyticsConfig = { provider: null, domain: 'stewed.app', ...URLS };

describe('site config', () => {
  it('turns on cookie-free Plausible for stewed.app with the tagged-events bundle', () => {
    expect(ANALYTICS.provider).toBe('plausible');
    expect(ANALYTICS.domain).toBe('stewed.app');
    expect(ANALYTICS.scriptSrc).toMatch(/tagged-events/);
  });
});

describe('plausibleScript', () => {
  it('returns script attributes from config when on and enabled', () => {
    expect(plausibleScript(ON)).toEqual({ src: URLS.scriptSrc, domain: 'stewed.app', api: URLS.eventEndpoint });
  });

  it('returns null when off or suppressed on the layout (NotesLayout)', () => {
    expect(plausibleScript(OFF)).toBeNull();
    expect(plausibleScript(ON, false)).toBeNull();
  });
});

describe('analyticsCspOrigins', () => {
  it('derives the script and event origins from config', () => {
    expect(analyticsCspOrigins(ON)).toEqual({ script: ['https://plausible.io'], connect: ['https://plausible.io'] });
  });

  it('is empty when analytics are off', () => {
    expect(analyticsCspOrigins(OFF)).toEqual({ script: [], connect: [] });
  });
});

describe('tagged-event helpers', () => {
  it('encodes spaces as + and omits undefined props', () => {
    expect(plausibleEventClasses(ON, 'Copy brew command')).toEqual(['plausible-event-name=Copy+brew+command']);
    expect(plausibleEventClasses(ON, 'Download', { location: 'hero', channel: undefined, version: '1.0.0 beta 2' })).toEqual([
      'plausible-event-name=Download',
      'plausible-event-location=hero',
      'plausible-event-version=1.0.0+beta+2',
    ]);
  });

  it('returns no classes when analytics are off', () => {
    expect(downloadEventClasses(OFF, { location: 'hero', channel: 'stable', version: '1.0.0', file: 'dmg' })).toEqual([]);
    expect(waitlistEventClasses(OFF, 'hero')).toEqual([]);
    expect(pressKitEventClasses(OFF)).toEqual([]);
    expect(commandCopyEventClasses(OFF, 'brew install --cask brightdigit/tap/stewed')).toEqual([]);
    expect(pressCopyEventClasses(OFF)).toEqual([]);
  });

  it('tags real downloads with Download, location, channel, version and file', () => {
    expect(downloadEventClasses(ON, { location: 'releases', channel: 'beta', version: '1.0.0 beta 2', file: 'zip' })).toEqual([
      'plausible-event-name=Download',
      'plausible-event-location=releases',
      'plausible-event-channel=beta',
      'plausible-event-version=1.0.0+beta+2',
      'plausible-event-file=zip',
    ]);
  });

  it('tags the waitlist form with Join Waitlist and its location', () => {
    expect(waitlistEventClasses(ON, 'closing')).toEqual([
      'plausible-event-name=Join+Waitlist',
      'plausible-event-location=closing',
    ]);
  });

  it('gives the press kit its own event, never Download', () => {
    expect(pressKitEventClasses(ON)).toEqual(['plausible-event-name=Press+Kit+Download']);
    expect(EVENTS.pressKitDownload).not.toBe(EVENTS.download);
  });

  it('tags brew commands and leaves other commands untagged', () => {
    expect(commandCopyEventClasses(ON, 'brew upgrade --cask stewed')).toEqual(['plausible-event-name=Copy+brew+command']);
    expect(commandCopyEventClasses(ON, 'xcodebuild -downloadPlatform iOS')).toEqual([]);
  });

  it('tags press copy buttons with Copy press text', () => {
    expect(pressCopyEventClasses(ON)).toEqual(['plausible-event-name=Copy+press+text']);
  });
});

describe('wiring guards', () => {
  const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), 'utf8');

  it('NotesLayout leaves analytics out of Sparkle’s release-notes pages', () => {
    expect(read('../layouts/NotesLayout.astro')).toMatch(/<BaseHead[^>]*analytics=\{false\}/);
  });

  it('appcast.xml and releases/[tag] never reference analytics', () => {
    expect(read('../pages/appcast.xml.ts')).not.toMatch(/plausible|analytics/i);
    expect(read('../pages/releases/[tag].astro')).not.toMatch(/plausible|analytics/i);
  });

  it('the Nav pill only scrolls to the form or the CTA, so it is never a Download event', () => {
    expect(read('../components/Nav.astro')).not.toMatch(/EventClasses|plausible/);
  });
});
