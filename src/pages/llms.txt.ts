// /llms.txt (WEBSITE.md §17): plain-text Markdown summary of Stewed and its key
// pages for LLM tools, generated at build time from src/config.ts, the derived
// release state, and the help and legal content collections so nothing drifts.
import type { APIRoute } from 'astro';
import { getCollection, getEntry } from 'astro:content';
import {
  ANALYTICS,
  APP_NAME,
  APP_REPO_URL,
  COMPANY_LEGAL_NAME,
  COMPANY_NAME,
  COMPANY_URL,
  HOMEBREW,
  MIN_MACOS,
  REPO_PUBLIC,
  SITE_URL,
  SUPPORT_EMAIL,
} from '../config';
import { renderLlmsTxt } from '../lib/llms';
import { getReleaseState } from '../lib/releases';

export const prerender = true;

export const GET: APIRoute = async () => {
  const [helpEntries, privacyEntry, termsEntry] = await Promise.all([
    getCollection('help'),
    getEntry('legal', 'privacy'),
    getEntry('legal', 'terms'),
  ]);
  if (!privacyEntry) throw new Error('Missing src/content/legal/privacy.mdx');
  if (!termsEntry) throw new Error('Missing src/content/legal/terms.mdx');

  const body = renderLlmsTxt({
    appName: APP_NAME,
    siteUrl: SITE_URL,
    companyName: COMPANY_NAME,
    companyLegalName: COMPANY_LEGAL_NAME,
    companyUrl: COMPANY_URL,
    minMacos: MIN_MACOS,
    supportEmail: SUPPORT_EMAIL,
    repoPublic: REPO_PUBLIC,
    appRepoUrl: APP_REPO_URL,
    homebrewInstall: HOMEBREW.install,
    analyticsProvider: ANALYTICS.provider,
    releaseState: getReleaseState(),
    helpArticles: helpEntries.map((entry) => ({
      id: entry.id,
      title: entry.data.title,
      description: entry.data.description,
      topic: entry.data.topic,
      order: entry.data.order,
    })),
    legal: {
      privacy: {
        title: privacyEntry.data.title,
        description: privacyEntry.data.description,
      },
      terms: {
        title: termsEntry.data.title,
        description: termsEntry.data.description,
      },
    },
  });

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
