import { describe, expect, it } from 'vitest';
import { faqPageJsonLd, htmlToText, SUPPORT_FAQ } from './support';
import { APP_HELP_URLS, HOMEBREW } from '../config';

describe('SUPPORT_FAQ', () => {
  it('has the twelve questions from WEBSITE.md §13 with unique, fragment-safe ids', () => {
    expect(SUPPORT_FAQ).toHaveLength(12);
    const ids = SUPPORT_FAQ.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z][a-z0-9-]*$/);
  });

  it('links every answer to a help page the app also links to', () => {
    for (const entry of SUPPORT_FAQ) {
      expect(APP_HELP_URLS as ReadonlyArray<string>).toContain(entry.link.href);
    }
  });

  it('uses curly quotes and no straight quotes in rendered copy', () => {
    for (const entry of SUPPORT_FAQ) {
      const text = `${entry.question} ${htmlToText(entry.answerHtml)}`;
      expect(text).not.toMatch(/["']/);
    }
  });

  it('takes the Homebrew uninstall command from config', () => {
    const uninstall = SUPPORT_FAQ.find((entry) => entry.id === 'uninstall');
    expect(uninstall?.answerHtml).toContain(HOMEBREW.uninstall);
  });
});

describe('faqPageJsonLd', () => {
  it('emits a FAQPage with plain-text answers', () => {
    const ld = faqPageJsonLd(SUPPORT_FAQ);
    expect(ld['@type']).toBe('FAQPage');
    expect(ld.mainEntity).toHaveLength(SUPPORT_FAQ.length);
    for (const q of ld.mainEntity) expect(q.acceptedAnswer.text).not.toMatch(/[<>]/);
  });
});

describe('htmlToText', () => {
  it('drops tags and collapses whitespace', () => {
    expect(htmlToText('Run <code>a &amp; b</code>\n now.')).toBe('Run a & b now.');
  });
});
