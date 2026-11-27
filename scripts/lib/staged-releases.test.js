import { describe, expect, it } from 'vitest';
import { stagedReleasesToPublish } from './staged-releases.js';

const file = (releases, sample = false) => JSON.stringify({ sample, releases });
const entry = (tag, build) => ({ tag, build });

describe('stagedReleasesToPublish', () => {
  it('publishes the drafts that releases.json lists', () => {
    const result = stagedReleasesToPublish(
      file([entry('v1.0.0-beta.2', 2), entry('v1.0.0-beta.1', 1)]),
      [
        { id: 20, tag_name: 'v1.0.0-beta.2', draft: true },
        { id: 10, tag_name: 'v1.0.0-beta.1', draft: false },
      ],
    );
    expect(result).toEqual({ publish: [{ id: 20, tag: 'v1.0.0-beta.2' }], problems: [] });
  });

  it('leaves drafts that releases.json doesn’t list (staged but not merged)', () => {
    const result = stagedReleasesToPublish(file([entry('v1.0.0-beta.1', 1)]), [
      { id: 10, tag_name: 'v1.0.0-beta.1', draft: false },
      { id: 30, tag_name: 'v1.0.0-beta.3', draft: true },
    ]);
    expect(result).toEqual({ publish: [], problems: [] });
  });

  it('reports an entry with no Release', () => {
    const result = stagedReleasesToPublish(file([entry('v1.0.0-beta.4', 4)]), []);
    expect(result.publish).toEqual([]);
    expect(result.problems).toEqual([
      'v1.0.0-beta.4 (build 4) has no GitHub Release on this repo, so its download URLs would 404.',
    ]);
  });

  it('reports a tag with more than one Release', () => {
    const result = stagedReleasesToPublish(file([entry('v1.0.0', 9)]), [
      { id: 1, tag_name: 'v1.0.0', draft: true },
      { id: 2, tag_name: 'v1.0.0', draft: true },
    ]);
    expect(result.publish).toEqual([]);
    expect(result.problems).toHaveLength(1);
  });

  it('does nothing for sample data or a missing file', () => {
    expect(stagedReleasesToPublish(file([entry('v1.0.0-beta.1', 1)], true), [])).toEqual({ publish: [], problems: [] });
    expect(stagedReleasesToPublish(null, [])).toEqual({ publish: [], problems: [] });
  });

  it('reports invalid JSON', () => {
    expect(stagedReleasesToPublish('{', []).problems).toHaveLength(1);
  });
});
