// Content collections (WEBSITE.md §9.3).
//
// - `help`: one Markdown/MDX file per article in src/content/help/; the slug is the
//   file name and /help/[slug] renders it with HelpLayout. The app hard-codes these
//   paths (APP_HELP_URLS), so never rename a file without a redirect page.
// - `legal`: privacy and terms in src/content/legal/.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { HELP_TOPIC_IDS } from './lib/help';

const help = defineCollection({
  loader: glob({ pattern: '*.{md,mdx}', base: './src/content/help' }),
  schema: z.object({
    title: z.string(),
    description: z.string().max(160), // meta description and index card text
    topic: z.enum(HELP_TOPIC_IDS),
    order: z.number(),
    // Completes “Opens from …” in the OpensFromBadge, e.g. "the delete confirmation".
    // Set it on every article the app opens (R9.6).
    opensFrom: z.string().optional(),
    updated: z.coerce.date(),
    related: z.array(z.string()).default([]), // slugs; the help issue makes missing ones fail the build
  }),
});

const legal = defineCollection({
  loader: glob({ pattern: '*.{md,mdx}', base: './src/content/legal' }),
  schema: z.object({
    title: z.string(),
    description: z.string().max(160),
    lede: z.string().optional(), // shown under the h1 by ContentLayout
    updated: z.coerce.date(),
  }),
});

export const collections = { help, legal };
