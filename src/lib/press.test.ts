import { describe, expect, it } from 'vitest';
import type { Release, ReleaseState } from './releases';
import { latestVersionLabel, releaseDateLabel, versionLabel } from './press';

function release(overrides: Partial<Release>): Release {
  return {
    version: '1.0.0',
    build: 10,
    channel: 'stable',
    tag: 'v1.0.0',
    date: '2026-12-01T17:00:00Z',
    minimumSystemVersion: '27.0',
    dmg: { url: 'https://downloads.example.invalid/a.dmg', length: 1 },
    zip: { url: 'https://downloads.example.invalid/a.zip', length: 1, edSignature: 'x' },
    notes: '',
    ...overrides,
  };
}

const beta = release({ channel: 'beta', betaNumber: 2, build: 9, tag: 'v1.0.0-beta.2', date: '2026-11-06T17:00:00Z' });
const stable1 = release({});
const stable2 = release({ version: '1.1.0', build: 14, tag: 'v1.1.0', date: '2027-02-01T17:00:00Z' });

describe('versionLabel', () => {
  it('names betas with their number', () => {
    expect(versionLabel(beta)).toBe('1.0.0 beta 2');
    expect(versionLabel(stable1)).toBe('1.0.0');
  });
});

describe('releaseDateLabel', () => {
  it('is “To be announced” before any release', () => {
    const state: ReleaseState = { state: 'comingSoon', latestStable: null, latestBeta: null };
    expect(releaseDateLabel(state, [])).toBe('To be announced');
  });

  it('is “In public beta” before the first stable', () => {
    const state: ReleaseState = { state: 'beta', latestStable: null, latestBeta: beta };
    expect(releaseDateLabel(state, [beta])).toBe('In public beta');
  });

  it('is the first stable release’s date once released, not the latest', () => {
    const state: ReleaseState = { state: 'released', latestStable: stable2, latestBeta: null };
    expect(releaseDateLabel(state, [stable2, beta, stable1])).toBe('December 1, 2026');
  });

  it('falls back to the latest stable when the list has no stable', () => {
    const state: ReleaseState = { state: 'released', latestStable: stable2, latestBeta: null };
    expect(releaseDateLabel(state, [])).toBe('February 1, 2027');
  });
});

describe('latestVersionLabel', () => {
  it('follows the release state', () => {
    expect(latestVersionLabel({ state: 'comingSoon', latestStable: null, latestBeta: null })).toBe('Not released yet');
    expect(latestVersionLabel({ state: 'beta', latestStable: null, latestBeta: beta })).toBe('1.0.0 beta 2');
    expect(latestVersionLabel({ state: 'released', latestStable: stable2, latestBeta: beta })).toBe('1.1.0');
  });
});
