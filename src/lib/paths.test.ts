import { describe, expect, it } from 'vitest';
import { canonicalUrl, linkState, normalizePath } from './paths';

describe('normalizePath', () => {
  it('drops trailing slashes and index.html', () => {
    expect(normalizePath('/help/icloud/')).toBe('/help/icloud');
    expect(normalizePath('/help/index.html')).toBe('/help');
    expect(normalizePath('/')).toBe('/');
    expect(normalizePath('')).toBe('/');
  });
});

describe('linkState', () => {
  it('marks the exact page', () => {
    expect(linkState('/help/', '/help')).toBe('page');
  });
  it('marks a section for pages under it', () => {
    expect(linkState('/help/icloud/', '/help')).toBe('section');
  });
  it('never treats the home link as a section', () => {
    expect(linkState('/help/', '/')).toBeNull();
  });
  it('does not match prefixes that are not path segments', () => {
    expect(linkState('/helpful', '/help')).toBeNull();
  });
});

describe('canonicalUrl', () => {
  it('uses the trailing-slash form', () => {
    expect(canonicalUrl('https://stewed.app', '/help/icloud')).toBe('https://stewed.app/help/icloud/');
    expect(canonicalUrl('https://stewed.app/', '/')).toBe('https://stewed.app/');
  });
  it('keeps file paths', () => {
    expect(canonicalUrl('https://stewed.app', '/404.html')).toBe('https://stewed.app/404.html');
  });
});
