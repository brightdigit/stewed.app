// /appcast.xml (WEBSITE.md §8): Stewed’s Sparkle feed. Every shipped build bakes
// https://stewed.app/appcast.xml into SUFeedURL, so this path must never move.
// getReleases() validates src/data/releases.json, so invalid data fails the build.
import type { APIRoute } from 'astro';
import { SITE_URL } from '../config';
import { renderAppcast } from '../lib/appcast';
import { getReleases } from '../lib/releases';

export const prerender = true;

export const GET: APIRoute = () =>
  new Response(renderAppcast(getReleases(), { siteUrl: SITE_URL }), {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
