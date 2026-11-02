import { describe, expect, it } from 'vitest';
import { HELP_EXTRA_LINKS, helpToc, resolveRelated } from './help';

const articles = [
  { id: 'runtime-status', title: 'How runtime statuses work' },
  { id: 'deleting-runtimes', title: 'Deleting runtimes safely' },
];

describe('resolveRelated', () => {
  it('turns slugs into help links, in order', () => {
    expect(resolveRelated('deleting-runtimes', ['runtime-status'], articles)).toEqual([
      { title: 'How runtime statuses work', href: '/help/runtime-status' },
    ]);
  });

  it('accepts known site pages', () => {
    expect(resolveRelated('icloud', ['/privacy', 'deleting-runtimes'], articles)).toEqual([
      { title: 'Privacy Policy', href: '/privacy' },
      { title: 'Deleting runtimes safely', href: '/help/deleting-runtimes' },
    ]);
  });

  it('fails on a slug that doesn’t exist', () => {
    expect(() => resolveRelated('icloud', ['nope'], articles)).toThrow(/“nope” doesn’t exist/);
  });

  it('fails on an unknown site path', () => {
    expect(() => resolveRelated('icloud', ['/blog'], articles)).toThrow(/“\/blog”/);
  });

  it('fails when an article lists itself', () => {
    expect(() => resolveRelated('runtime-status', ['runtime-status'], articles)).toThrow(/itself/);
  });
});

describe('HELP_EXTRA_LINKS', () => {
  it('keeps the app’s #cant-delete anchor', () => {
    expect(HELP_EXTRA_LINKS.map((link) => link.href)).toContain('/help/runtime-status#cant-delete');
  });
});

describe('helpToc', () => {
  const source = [
    '## The statuses',
    'Text.',
    '```md',
    '## Not a heading',
    '```',
    '## The rules',
    '<h2 id="cant-delete">Runtimes you can’t delete</h2>',
    '### A subsection',
  ].join('\n');
  const collected = [
    { depth: 2, slug: 'the-statuses', text: 'The statuses' },
    { depth: 2, slug: 'the-rules', text: 'The rules' },
    { depth: 3, slug: 'a-subsection', text: 'A subsection' },
  ];

  it('keeps Markdown h2s and adds JSX h2s with their ids, in order', () => {
    expect(helpToc(source, collected)).toEqual([
      { depth: 2, slug: 'the-statuses', text: 'The statuses' },
      { depth: 2, slug: 'the-rules', text: 'The rules' },
      { depth: 2, slug: 'cant-delete', text: 'Runtimes you can’t delete' },
    ]);
  });

  it('returns the collected h2s when there are no JSX headings', () => {
    expect(helpToc('## The statuses\n\n## The rules', collected).map((h) => h.slug)).toEqual([
      'the-statuses',
      'the-rules',
    ]);
  });
});

describe('HELP_CARD_GLYPHS', () => {
  it('gives every app help URL a glyph on the help index', async () => {
    const { APP_HELP_URLS } = await import('../config');
    const { HELP_CARD_GLYPHS } = await import('./help');
    for (const url of APP_HELP_URLS.filter((u) => u !== '/help')) expect(HELP_CARD_GLYPHS[url], url).toBeDefined();
  });
});
