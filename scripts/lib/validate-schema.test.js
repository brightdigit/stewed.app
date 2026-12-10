import { describe, expect, it } from 'vitest';
import {
  expectedTypesFor,
  jsonLdBlocksIn,
  validateHtml,
  validateJsonLdBlock,
  validateSitePages,
} from './validate-schema.js';

const validSoftwareApplication = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Stewed',
  description: 'Safely delete old beta simulator runtimes.',
  applicationCategory: 'DeveloperApplication',
  operatingSystem: 'macOS 27',
  url: 'https://stewed.app',
  softwareVersion: '1.0.0 beta 2',
  downloadUrl: 'https://stewed.app/Stewed.dmg',
  license: 'https://opensource.org/license/mit',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  publisher: { '@type': 'Organization', name: 'BrightDigit', url: 'https://brightdigit.com' },
};

const validTechArticle = {
  '@context': 'https://schema.org',
  '@type': 'TechArticle',
  headline: 'Deleting runtimes safely',
  description: 'How Stewed confirms every delete.',
  url: 'https://stewed.app/help/deleting-runtimes/',
  mainEntityOfPage: 'https://stewed.app/help/deleting-runtimes/',
  dateModified: '2026-11-01',
  inLanguage: 'en',
  articleSection: 'Basics',
  about: {
    '@type': 'SoftwareApplication',
    name: 'Stewed',
    operatingSystem: 'macOS',
    applicationCategory: 'DeveloperApplication',
  },
  author: { '@type': 'Organization', name: 'BrightDigit', url: 'https://brightdigit.com' },
  publisher: { '@type': 'Organization', name: 'BrightDigit', url: 'https://brightdigit.com' },
};

const validBreadcrumbList = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Stewed', item: 'https://stewed.app/' },
    { '@type': 'ListItem', position: 2, name: 'Help', item: 'https://stewed.app/help/' },
    { '@type': 'ListItem', position: 3, name: 'Deleting runtimes safely', item: 'https://stewed.app/help/deleting-runtimes/' },
  ],
};

const validFaqPage = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'Is it safe to delete a beta runtime?',
      acceptedAnswer: { '@type': 'Answer', text: 'Yes, when a newer runtime is installed.' },
    },
  ],
};

const validHowTo = {
  '@context': 'https://schema.org',
  '@type': 'HowTo',
  name: 'Delete old beta simulator runtimes',
  step: [
    { '@type': 'HowToStep', text: 'Open Stewed.' },
    { '@type': 'HowToStep', text: 'Select superseded runtimes and confirm deletion.' },
  ],
};

const validOrganization = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'BrightDigit',
  url: 'https://brightdigit.com',
};

const wrap = (data) => `<script type="application/ld+json">${JSON.stringify(data)}</script>`;

describe('jsonLdBlocksIn', () => {
  it('extracts application/ld+json blocks and ignores other scripts', () => {
    const html = `
      <script>console.log('hi')</script>
      <script type="text/javascript">var x = 1;</script>
      <script type="application/ld+json">{"a":1}</script>
      <script id="s2" type='APPLICATION/LD+JSON; charset=utf-8'>{"b":2}</script>
    `;
    expect(jsonLdBlocksIn(html)).toEqual(['{"a":1}', '{"b":2}']);
  });

  it('ignores data-type="application/ld+json" and reads type= after other attributes', () => {
    const html = `
      <script data-type="application/ld+json">{"skip":1}</script>
      <script data-type="text/plain" type="application/ld+json">{"keep":1}</script>
      <script
        type="application/ld+json">{"keep":2}</script>
    `;
    expect(jsonLdBlocksIn(html)).toEqual(['{"keep":1}', '{"keep":2}']);
  });
});

describe('validateJsonLdBlock — structure, JSON and @context', () => {
  it('fails on empty block and invalid JSON', () => {
    expect(validateJsonLdBlock('   ').problems).toHaveLength(1);
    expect(validateJsonLdBlock('{ broken').problems[0]).toMatch(/invalid JSON/);
  });

  it('fails on primitive roots or empty arrays', () => {
    expect(validateJsonLdBlock('"hello"').problems[0]).toMatch(/root must be/);
    expect(validateJsonLdBlock('[]').problems[0]).toMatch(/must not be empty/);
  });

  it('fails on missing or non-schema.org @context', () => {
    const { '@context': _, ...withoutContext } = validOrganization;
    expect(validateJsonLdBlock(JSON.stringify(withoutContext)).problems[0]).toMatch(/@context/);
    expect(
      validateJsonLdBlock(JSON.stringify({ ...validOrganization, '@context': 'http://schema.org' })).problems[0],
    ).toMatch(/@context/);
  });

  it('fails on missing or unsupported @type', () => {
    const { '@type': _, ...withoutType } = validOrganization;
    expect(validateJsonLdBlock(JSON.stringify(withoutType)).problems[0]).toMatch(/@type/);
    expect(
      validateJsonLdBlock(JSON.stringify({ '@context': 'https://schema.org', '@type': 'UnknownThing' })).problems[0],
    ).toMatch(/unsupported @type/);
  });

  it('supports arrays of entities and @graph containers', () => {
    const arrayResult = validateJsonLdBlock(JSON.stringify([validTechArticle, validBreadcrumbList]));
    expect(arrayResult.problems).toEqual([]);
    expect(arrayResult.types).toEqual(['TechArticle', 'BreadcrumbList']);

    const { '@context': _a, ...articleNode } = validTechArticle;
    const { '@context': _b, ...breadcrumbNode } = validBreadcrumbList;
    const graphResult = validateJsonLdBlock(
      JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [articleNode, breadcrumbNode],
      }),
    );
    expect(graphResult.problems).toEqual([]);
    expect(graphResult.types).toEqual(['TechArticle', 'BreadcrumbList']);
  });

  it('fails on @graph without @context or with empty @graph', () => {
    const { '@context': _, ...orgNode } = validOrganization;
    expect(validateJsonLdBlock(JSON.stringify({ '@graph': [orgNode] })).problems[0]).toMatch(/@context/);
    expect(
      validateJsonLdBlock(JSON.stringify({ '@context': 'https://schema.org', '@graph': [] })).problems[0],
    ).toMatch(/@graph/);
  });
});

describe('validateJsonLdBlock — SoftwareApplication', () => {
  it('passes valid SoftwareApplication (including comingSoon without version/downloadUrl)', () => {
    expect(validateJsonLdBlock(JSON.stringify(validSoftwareApplication)).problems).toEqual([]);
    const { softwareVersion: _v, downloadUrl: _d, ...comingSoon } = validSoftwareApplication;
    expect(validateJsonLdBlock(JSON.stringify(comingSoon)).problems).toEqual([]);
  });

  it('fails when required properties or nested Offer/Organization are missing or invalid', () => {
    const { name: _n, ...noName } = validSoftwareApplication;
    expect(validateJsonLdBlock(JSON.stringify(noName)).problems[0]).toMatch(/"name"/);

    const { applicationCategory: _c, ...noCategory } = validSoftwareApplication;
    expect(validateJsonLdBlock(JSON.stringify(noCategory)).problems[0]).toMatch(/"applicationCategory"/);

    const { operatingSystem: _o, ...noOs } = validSoftwareApplication;
    expect(validateJsonLdBlock(JSON.stringify(noOs)).problems[0]).toMatch(/"operatingSystem"/);

    const { offers: _of, ...noOffers } = validSoftwareApplication;
    expect(validateJsonLdBlock(JSON.stringify(noOffers)).problems[0]).toMatch(/"offers"/);

    const badOffer = { ...validSoftwareApplication, offers: { '@type': 'Offer', price: '-5', priceCurrency: 'dollars' } };
    expect(validateJsonLdBlock(JSON.stringify(badOffer)).problems).toHaveLength(2);

    const badPublisher = { ...validSoftwareApplication, publisher: { '@type': 'Organization', name: 'BrightDigit', url: '/relative' } };
    expect(validateJsonLdBlock(JSON.stringify(badPublisher)).problems[0]).toMatch(/valid "url"/);
  });

  it('does not require url on a nested author/publisher Organization (Google doesn’t)', () => {
    const noUrlPublisher = { ...validSoftwareApplication, publisher: { '@type': 'Organization', name: 'BrightDigit' } };
    expect(validateJsonLdBlock(JSON.stringify(noUrlPublisher)).problems).toEqual([]);
    const noUrlAuthor = { ...validTechArticle, author: { '@type': 'Organization', name: 'BrightDigit' } };
    expect(validateJsonLdBlock(JSON.stringify(noUrlAuthor)).problems).toEqual([]);
  });

  it('fails a TechArticle headline longer than 110 characters', () => {
    expect(validateJsonLdBlock(JSON.stringify({ ...validTechArticle, headline: 'x'.repeat(110) })).problems).toEqual([]);
    expect(validateJsonLdBlock(JSON.stringify({ ...validTechArticle, headline: 'x'.repeat(111) })).problems[0]).toMatch(
      /longer than 110/,
    );
  });

  it('fails an FAQ answer that contains HTML', () => {
    const withHtml = {
      ...validFaqPage,
      mainEntity: [{ ...validFaqPage.mainEntity[0], acceptedAnswer: { '@type': 'Answer', text: 'See <a href="/help/">Help</a>.' } }],
    };
    expect(validateJsonLdBlock(JSON.stringify(withHtml)).problems[0]).toMatch(/contains HTML/);
    const lessThan = {
      ...validFaqPage,
      mainEntity: [{ ...validFaqPage.mainEntity[0], acceptedAnswer: { '@type': 'Answer', text: 'Needs macOS 27 or later, so 26 < 27 won’t do.' } }],
    };
    expect(validateJsonLdBlock(JSON.stringify(lessThan)).problems).toEqual([]);
  });
});

describe('validateJsonLdBlock — TechArticle', () => {
  it('passes valid TechArticle (including nested about SoftwareApplication without offers)', () => {
    expect(validateJsonLdBlock(JSON.stringify(validTechArticle)).problems).toEqual([]);
  });

  it('fails when required properties are missing or invalid', () => {
    const { headline: _h, ...noHeadline } = validTechArticle;
    expect(validateJsonLdBlock(JSON.stringify(noHeadline)).problems[0]).toMatch(/"headline"/);

    const { description: _d, ...noDescription } = validTechArticle;
    expect(validateJsonLdBlock(JSON.stringify(noDescription)).problems[0]).toMatch(/"description"/);

    const { url: _u, ...noUrl } = validTechArticle;
    expect(validateJsonLdBlock(JSON.stringify(noUrl)).problems[0]).toMatch(/"url"/);

    const { dateModified: _dm, ...noDate } = validTechArticle;
    expect(validateJsonLdBlock(JSON.stringify(noDate)).problems[0]).toMatch(/dateModified/);

    const badDate = { ...validTechArticle, dateModified: 'November 1, 2026' };
    expect(validateJsonLdBlock(JSON.stringify(badDate)).problems[0]).toMatch(/dateModified/);

    const { author: _a, ...noAuthor } = validTechArticle;
    expect(validateJsonLdBlock(JSON.stringify(noAuthor)).problems[0]).toMatch(/"author"/);

    const { publisher: _p, ...noPublisher } = validTechArticle;
    expect(validateJsonLdBlock(JSON.stringify(noPublisher)).problems[0]).toMatch(/"publisher"/);
  });
});

describe('validateJsonLdBlock — HowTo', () => {
  it('passes valid HowTo with HowToStep, strings, and HowToSection', () => {
    expect(validateJsonLdBlock(JSON.stringify(validHowTo)).problems).toEqual([]);
    const withSection = {
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: 'Clean up runtimes',
      step: [
        {
          '@type': 'HowToSection',
          name: 'Review',
          itemListElement: ['Open Stewed', { '@type': 'HowToStep', name: 'Check statuses' }],
        },
      ],
    };
    expect(validateJsonLdBlock(JSON.stringify(withSection)).problems).toEqual([]);
  });

  it('fails when name or steps are missing or invalid', () => {
    const { name: _n, ...noName } = validHowTo;
    expect(validateJsonLdBlock(JSON.stringify(noName)).problems[0]).toMatch(/"name"/);

    expect(validateJsonLdBlock(JSON.stringify({ ...validHowTo, step: [] })).problems[0]).toMatch(/"step"/);
    expect(
      validateJsonLdBlock(JSON.stringify({ ...validHowTo, step: [{ '@type': 'HowToStep' }] })).problems[0],
    ).toMatch(/"text" or "name"/);
  });
});

describe('validateJsonLdBlock — FAQPage', () => {
  it('passes valid FAQPage', () => {
    expect(validateJsonLdBlock(JSON.stringify(validFaqPage)).problems).toEqual([]);
  });

  it('fails when mainEntity, Question, or Answer is missing or invalid', () => {
    expect(validateJsonLdBlock(JSON.stringify({ ...validFaqPage, mainEntity: [] })).problems[0]).toMatch(/mainEntity/);

    const badQuestion = {
      ...validFaqPage,
      mainEntity: [{ '@type': 'Question', name: '', acceptedAnswer: { '@type': 'Answer', text: '' } }],
    };
    expect(validateJsonLdBlock(JSON.stringify(badQuestion)).problems).toHaveLength(2);

    const missingAnswer = {
      ...validFaqPage,
      mainEntity: [{ '@type': 'Question', name: 'Why?' }],
    };
    expect(validateJsonLdBlock(JSON.stringify(missingAnswer)).problems[0]).toMatch(/acceptedAnswer/);
  });
});

describe('validateJsonLdBlock — Organization', () => {
  it('passes valid Organization and fails when name or url is missing', () => {
    expect(validateJsonLdBlock(JSON.stringify(validOrganization)).problems).toEqual([]);
    expect(validateJsonLdBlock(JSON.stringify({ '@context': 'https://schema.org', '@type': 'Organization', url: 'https://brightdigit.com' })).problems[0]).toMatch(/"name"/);
    expect(validateJsonLdBlock(JSON.stringify({ '@context': 'https://schema.org', '@type': 'Organization', name: 'BrightDigit', url: '/relative' })).problems[0]).toMatch(/"url"/);
  });
});

describe('validateJsonLdBlock — BreadcrumbList', () => {
  it('passes valid BreadcrumbList (including last item without item URL)', () => {
    expect(validateJsonLdBlock(JSON.stringify(validBreadcrumbList)).problems).toEqual([]);
    const omitLastUrl = {
      ...validBreadcrumbList,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Stewed', item: 'https://stewed.app/' },
        { '@type': 'ListItem', position: 2, name: 'Help' },
      ],
    };
    expect(validateJsonLdBlock(JSON.stringify(omitLastUrl)).problems).toEqual([]);
  });

  it('fails on empty list, non-sequential positions, missing name, or missing/invalid item URL', () => {
    expect(validateJsonLdBlock(JSON.stringify({ ...validBreadcrumbList, itemListElement: [] })).problems[0]).toMatch(
      /itemListElement/,
    );

    const badOrder = {
      ...validBreadcrumbList,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Stewed', item: 'https://stewed.app/' },
        { '@type': 'ListItem', position: 3, name: 'Help', item: 'https://stewed.app/help/' },
      ],
    };
    expect(validateJsonLdBlock(JSON.stringify(badOrder)).problems[0]).toMatch(/position.*2/);

    const missingNonLastUrl = {
      ...validBreadcrumbList,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Stewed' },
        { '@type': 'ListItem', position: 2, name: 'Help', item: 'https://stewed.app/help/' },
      ],
    };
    expect(validateJsonLdBlock(JSON.stringify(missingNonLastUrl)).problems[0]).toMatch(/"item"/);
  });
});

describe('validateHtml & validateSitePages', () => {
  it('aggregates valid blocks across pages and counts types', () => {
    const result = validateSitePages([
      { source: '/index.html', html: `<html><head>${wrap(validSoftwareApplication)}</head></html>` },
      { source: '/help/a/index.html', html: `<html><head>${wrap([validTechArticle, validBreadcrumbList])}</head></html>` },
      { source: '/support/index.html', html: `<html><head>${wrap(validFaqPage)}</head></html>` },
      { source: '/404.html', html: '<html><head><title>404</title></head></html>' },
    ]);
    expect(result.problems).toEqual([]);
    expect(result.pagesScanned).toBe(4);
    expect(result.pagesWithSchema).toBe(3);
    expect(result.blocks).toBe(3);
    expect(result.entities).toBe(4);
    expect(result.typeCounts).toEqual({
      SoftwareApplication: 1,
      TechArticle: 1,
      BreadcrumbList: 1,
      FAQPage: 1,
    });
  });

  it('fails if zero JSON-LD blocks are found across the site', () => {
    const result = validateSitePages([{ source: '/index.html', html: '<html><body>No schema</body></html>' }], { expected: {} });
    expect(result.problems).toHaveLength(1);
    expect(result.problems[0]).toMatch(/no <script type="application\/ld\+json"> blocks found/);
  });

  it('requires each page’s expected types, and help articles’ TechArticle + BreadcrumbList', () => {
    const result = validateSitePages([
      { source: '/index.html', html: wrap(validBreadcrumbList) },
      { source: '/support/index.html', html: '<html></html>' },
      { source: '/help/a/index.html', html: wrap(validTechArticle) },
      { source: '/help/index.html', html: '<html></html>' },
    ]);
    expect(result.problems).toEqual([
      '/index.html: expected SoftwareApplication JSON-LD',
      '/support/index.html: expected FAQPage JSON-LD',
      '/help/a/index.html: expected BreadcrumbList JSON-LD',
    ]);
  });

  it('counts types inside @graph and arrays toward a page’s expectations', () => {
    const graph = { '@context': 'https://schema.org', '@graph': [validTechArticle, validBreadcrumbList].map(({ '@context': _, ...n }) => n) };
    const result = validateSitePages([
      { source: '/index.html', html: wrap([validSoftwareApplication]) },
      { source: '/support/index.html', html: wrap(validFaqPage) },
      { source: '/help/a/index.html', html: wrap(graph) },
    ]);
    expect(result.problems).toEqual([]);
  });

  it('fails when an expected page was not built', () => {
    const result = validateSitePages([{ source: '/index.html', html: wrap(validSoftwareApplication) }]);
    expect(result.problems).toEqual(['/support/index.html: page not built']);
  });

  it('expectedTypesFor maps pages to required types', () => {
    expect(expectedTypesFor('/index.html')).toEqual(['SoftwareApplication']);
    expect(expectedTypesFor('/support/index.html')).toEqual(['FAQPage']);
    expect(expectedTypesFor('/help/deleting-runtimes/index.html')).toEqual(['TechArticle', 'BreadcrumbList']);
    expect(expectedTypesFor('/help/index.html')).toEqual([]);
    expect(expectedTypesFor('/help/a/b/index.html')).toEqual([]);
    expect(expectedTypesFor('/releases/index.html')).toEqual([]);
  });

  it('reports page source and block index on errors', () => {
    const result = validateHtml('<script type="application/ld+json">{bad}</script>', '/broken/index.html');
    expect(result.problems[0]).toMatch(/^\/broken\/index\.html \(block #1\): invalid JSON/);
  });
});
