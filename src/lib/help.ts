// Help topics, in the order the help index and the HelpLayout sidebar show them
// (WEBSITE.md §9.4). The help collection's `topic` field uses these ids.

export const HELP_TOPIC_IDS = ['getting-started', 'runtimes', 'simulators', 'troubleshooting', 'reference'] as const;

export type HelpTopicId = (typeof HELP_TOPIC_IDS)[number];

export const HELP_TOPICS: ReadonlyArray<{ id: HelpTopicId; label: string }> = [
  { id: 'getting-started', label: 'Getting started' },
  { id: 'runtimes', label: 'Runtimes' },
  { id: 'simulators', label: 'Simulators' },
  { id: 'troubleshooting', label: 'Troubleshooting' },
  { id: 'reference', label: 'Reference' },
];

/**
 * Extra sidebar/index entries that point at a section rather than an article
 * (§5.6.7: “Runtimes you can’t delete” → /help/runtime-status#cant-delete).
 */
export const HELP_EXTRA_LINKS: ReadonlyArray<{ topic: HelpTopicId; title: string; href: string }> = [
  { topic: 'runtimes', title: 'Runtimes you can’t delete', href: '/help/runtime-status#cant-delete' },
];

export function helpTopicLabel(id: HelpTopicId): string {
  return HELP_TOPICS.find((topic) => topic.id === id)?.label ?? id;
}

/** Long date as shown on help and legal pages, e.g. “November 1, 2026” (UTC). */
export function formatLongDate(date: Date): string {
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}
