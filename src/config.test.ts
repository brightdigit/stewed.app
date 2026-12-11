import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { constBlock, readStringArray } from '../scripts/lib/site-checks.js';
import { APP_HELP_URLS, DOWNLOAD_HOSTS } from './config';

const source = readFileSync(new URL('./config.ts', import.meta.url), 'utf8');

describe('src/config.ts', () => {
  it('check-links reads the same APP_HELP_URLS the site uses', () => {
    expect(readStringArray(source, 'APP_HELP_URLS')).toEqual([...APP_HELP_URLS]);
  });

  it('lists every app help path from WEBSITE.md §9.1, including #cant-delete', () => {
    expect(APP_HELP_URLS).toEqual(
      expect.arrayContaining([
        '/help',
        '/help/deleting-runtimes',
        '/help/simctl',
        '/help/simctl-errors',
        '/help/icloud',
        '/help/xcode',
        '/help/release-data',
        '/help/runtime-status',
        '/help/runtime-status#cant-delete',
        '/help/simulators',
        '/help/install',
        '/help/keyboard-shortcuts',
        '/help/copy-and-export',
      ]),
    );
  });

  it('check-deploy-ready can find DOWNLOAD_HOSTS', () => {
    expect(constBlock(source, 'DOWNLOAD_HOSTS')).not.toBeNull();
    expect(DOWNLOAD_HOSTS.length).toBeGreaterThan(0);
  });
});
