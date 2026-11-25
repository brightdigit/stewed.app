// The support page's FAQ (WEBSITE.md §13). Each answer is trusted HTML written here,
// rendered in a <details> with a stable `id` for deep links, and also emitted as
// FAQPage JSON-LD (§17) as plain text.
//
// Every statement must hold for the app SPEC's v1 scope (AGENTS.md copy rules).
import { HOMEBREW } from '../config';

export interface FaqEntry {
  /** Stable fragment id, e.g. /support#icloud. Never rename one. */
  id: string;
  question: string;
  /** Trusted HTML (inline elements only: code, strong, span.menu-path). */
  answerHtml: string;
  /** The help article that covers it (§13: “Each links to its help article.”). */
  link: { href: string; label: string };
  /** Expanded on first load, as in the design. */
  open?: boolean;
}

const menu = (path: string) => `<span class="menu-path">${path}</span>`;

export const SUPPORT_FAQ: ReadonlyArray<FaqEntry> = [
  {
    id: 'safe-to-delete',
    question: 'Is it safe to delete a beta runtime?',
    answerHtml:
      'If Stewed marks it “Release installed” or “Newer beta installed”, a newer runtime of the same version is already on your Mac. ' +
      'Every delete asks you to confirm first, and can’t be undone. ' +
      `You can download any runtime again from ${menu('Xcode ▸ Settings ▸ Components')}.`,
    link: { href: '/help/deleting-runtimes', label: 'Deleting runtimes safely' },
    open: true,
  },
  {
    id: 'break-xcode',
    question: 'Will deleting a runtime break Xcode?',
    answerHtml:
      'No. Deleting a runtime removes that runtime, and the simulators that only it could run. ' +
      'Stewed only selects a beta when a newer runtime of the same version is installed, so you can still build and run on that version. ' +
      `If you need a runtime again, download it in ${menu('Xcode ▸ Settings ▸ Components')}.`,
    link: { href: '/help/deleting-runtimes', label: 'Deleting runtimes safely' },
  },
  {
    id: 'system-data',
    question: 'Why is “System Data” so big on my Mac?',
    answerHtml:
      'Simulator runtimes are often a large part of it. Each one takes several gigabytes, and macOS usually counts them as System Data, not as Xcode. ' +
      'Stewed lists every runtime with its size, in the same units as Finder.',
    link: { href: '/help/runtime-status', label: 'How runtime statuses work' },
  },
  {
    id: 'icloud',
    question: 'Why does Stewed need iCloud?',
    answerHtml:
      'Release data lives in a public CloudKit database that only signed-in iCloud users can read. ' +
      'That keeps out anonymous abuse and means no key ships inside the app. Stewed only reads it.',
    link: { href: '/help/icloud', label: 'Why Stewed needs iCloud' },
    open: true,
  },
  {
    id: 'release-available',
    question: 'A beta says “Release available”. Why isn’t it selected?',
    answerHtml:
      'The final has shipped, but it isn’t installed on your Mac, so you might still need the beta. ' +
      'Download the final in Xcode first, and Stewed then marks the beta “Release installed”.',
    link: { href: '/help/runtime-status', label: 'How runtime statuses work' },
    open: true,
  },
  {
    id: 'command-line-tools',
    question: 'Can I use Stewed with just the Command Line Tools?',
    answerHtml: 'No. The Command Line Tools don’t include simulators. Stewed needs a full copy of Xcode.',
    link: { href: '/help/xcode', label: 'Xcode and the Command Line Tools' },
  },
  {
    id: 'delete-unavailable',
    question: 'Does Delete Unavailable free runtime space?',
    answerHtml:
      'No. It deletes simulators whose runtime isn’t installed. The space is in the runtimes themselves, which you delete from the Runtimes list.',
    link: { href: '/help/simulators', label: 'Managing simulators' },
  },
  {
    id: 'sudo-sip',
    question: 'Does Stewed need sudo, or System Integrity Protection turned off?',
    answerHtml:
      'No. Stewed runs <code>xcrun simctl</code> as you, the same as Terminal does. ' +
      'It never asks for an administrator password, or for System Integrity Protection to be turned off.',
    link: { href: '/help/runtime-status', label: 'How runtime statuses work' },
  },
  {
    id: 'came-back',
    question: 'A runtime I deleted came back after a restart. Why?',
    answerHtml:
      'Developers have reported this on some recent versions of macOS and Xcode. ' +
      'Stewed deletes with <code>simctl</code>, the same tool Xcode uses, so it can’t prevent it. Delete the runtime again, and check whether a newer Xcode fixes it.',
    link: { href: '/help/simctl-errors', label: 'When a delete fails' },
  },
  {
    id: 'mac-app-store',
    question: 'Why isn’t Stewed on the Mac App Store?',
    answerHtml:
      'Stewed runs <code>xcrun simctl</code> to manage runtimes, and sandboxed Mac App Store apps can’t do that. ' +
      'It’s signed with Developer ID and notarized by Apple instead.',
    link: { href: '/help/install', label: 'Installing and updating Stewed' },
  },
  {
    id: 'beta-versions',
    question: 'How do I get beta versions?',
    answerHtml: `Choose ${menu('Stewed ▸ Settings…')} and turn on <strong>Include beta updates</strong>. It’s off by default.`,
    link: { href: '/help/install', label: 'Installing and updating Stewed' },
  },
  {
    id: 'uninstall',
    question: 'How do I uninstall Stewed?',
    answerHtml:
      'Quit Stewed and drag it from Applications to the Trash. ' +
      `If you installed with Homebrew, run <code>${HOMEBREW.uninstall}</code> instead. ` +
      'Deleting Stewed doesn’t affect your runtimes or simulators.',
    link: { href: '/help/install', label: 'Installing and updating Stewed' },
  },
];

/** Plain text from the trusted answer HTML (tags dropped; the few entities we use decoded). */
export function htmlToText(html: string): string {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

/** schema.org FAQPage for the support page (§17). */
export function faqPageJsonLd(faq: ReadonlyArray<FaqEntry>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((entry) => ({
      '@type': 'Question',
      name: entry.question,
      acceptedAnswer: { '@type': 'Answer', text: htmlToText(entry.answerHtml) },
    })),
  };
}
