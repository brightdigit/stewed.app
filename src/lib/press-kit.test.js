import { describe, expect, it } from 'vitest';
import {
  buildPressReadme,
  PRESS_ABOUT,
  readBooleanConst,
  readStringConst,
  staticFacts,
  wrap,
} from './press-kit.js';

const config = {
  appName: 'Stewed',
  companyName: 'BrightDigit',
  minMacOS: '27',
  siteUrl: 'https://stewed.app',
  supportEmail: 'support@stewed.app',
  repoPublic: false,
  appRepoUrl: 'https://github.com/brightdigit/Stewed',
};

describe('staticFacts', () => {
  it('omits Source while the repo is private', () => {
    expect(staticFacts(config).map((f) => f.label)).not.toContain('Source');
  });

  it('adds Source once the repo is public', () => {
    const source = staticFacts({ ...config, repoPublic: true }).find((f) => f.label === 'Source');
    expect(source).toEqual({
      label: 'Source',
      value: 'github.com/brightdigit/Stewed',
      href: 'https://github.com/brightdigit/Stewed',
    });
  });
});

describe('buildPressReadme', () => {
  const readme = buildPressReadme(config);

  it('uses the support address as the press contact, never press@', () => {
    expect(readme).toContain('support@stewed.app');
    expect(readme).not.toContain('press@');
  });

  it('never mentions the private repo while REPO_PUBLIC is off', () => {
    expect(readme).not.toContain('github.com/brightdigit/Stewed');
    expect(buildPressReadme({ ...config, repoPublic: true })).toContain('https://github.com/brightdigit/Stewed');
  });

  it('includes the fact sheet, descriptions and the BushelCatalog credit', () => {
    expect(readme).toContain('macOS 27 or later');
    expect(readme).toContain('Short description');
    expect(readme).toContain('Long description');
    expect(PRESS_ABOUT.join(' ')).toContain('BushelCatalog');
    expect(readme).toContain('BushelCatalog');
  });

  it('wraps lines at 78 columns', () => {
    for (const line of readme.split('\n')) expect(line.length).toBeLessThanOrEqual(78);
  });
});

describe('wrap', () => {
  it('breaks between words', () => {
    expect(wrap('aaa bbb ccc', 7)).toBe('aaa bbb\nccc');
  });
});

describe('reading src/config.ts text', () => {
  const source = `export const SITE_URL = 'https://stewed.app';\nexport const REPO_PUBLIC: boolean = false;\n`;

  it('reads string and boolean constants', () => {
    expect(readStringConst(source, 'SITE_URL')).toBe('https://stewed.app');
    expect(readBooleanConst(source, 'REPO_PUBLIC')).toBe(false);
  });

  it('throws when a constant is missing', () => {
    expect(() => readStringConst(source, 'SUPPORT_EMAIL')).toThrow(/SUPPORT_EMAIL/);
  });
});

describe('icon appearances (WEBSITE.md §15)', () => {
  it('lists the six Icon Composer appearances, each with its own press PNG', async () => {
    const { PRESS_ICON_APPEARANCES, pressAppearancePath } = await import('./press-kit.js');
    expect(PRESS_ICON_APPEARANCES.map((a) => a.label)).toEqual([
      'Default',
      'Dark',
      'Clear light',
      'Clear dark',
      'Tinted light',
      'Tinted dark',
    ]);
    const paths = PRESS_ICON_APPEARANCES.map(pressAppearancePath);
    expect(new Set(paths).size).toBe(6);
    for (const path of paths) expect(path).toMatch(/^\/press\/app-icon\/icon(-[a-z-]+)?-1024\.png$/);
  });

  it('publishes only files the app script makes, under the same names', async () => {
    const { existsSync } = await import('node:fs');
    const { pressFiles } = await import('./press-kit.js');
    const files = pressFiles();
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      expect(file).toMatch(/^(app-icon\/icon(-[a-z-]+)?-\d+|screenshots\/(light|dark)-mode\/\d{2}-[a-z-]+)\.png$/);
      expect(existsSync(new URL(`../assets/app/${file}`, import.meta.url)), `src/assets/app/${file}`).toBe(true);
    }
  });

  it('names the appearances in the zip README', () => {
    const readme = buildPressReadme(config);
    expect(readme).toContain('6 Icon Composer appearances');
    expect(readme).toMatch(/tinted\s+dark/);
  });
});
