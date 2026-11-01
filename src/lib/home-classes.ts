// Tailwind class strings shared by the home-page components (design 01-home).
// Kept as full literals so Tailwind's scanner sees them.

/** Window screenshot shadow (light / dark). */
export const WINDOW_SHADOW =
  'shadow-[0_0_0_0.5px_rgb(0_0_0/0.12),0_22px_70px_rgb(16_40_80/0.22),0_6px_18px_rgb(0_0_0/0.08)] dark:shadow-[0_0_0_0.5px_rgb(255_255_255/0.14),0_24px_80px_rgb(0_0_0/0.6)]';

/** Alert-sheet screenshot shadow, floating over the window. */
export const SHEET_SHADOW = 'shadow-[0_0_0_0.5px_rgb(0_0_0/0.18),0_30px_70px_rgb(0_0_0/0.32)]';

/** Card surface. */
export const CARD =
  'rounded-2xl border border-border-soft bg-surface p-6 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_4px_16px_rgb(0_0_0/0.04)] dark:shadow-[0_0_0_0.5px_rgb(255_255_255/0.04)]';

/** The 40 px tinted square behind a card icon. */
export const GLYPH = 'flex size-10 items-center justify-center rounded-[10px] bg-accent-soft text-accent-text';

/** Section eyebrow. */
export const EYEBROW = 'mb-2.5 text-sm font-semibold text-accent-text';

/** Section h2. */
export const SECTION_H2 = 'text-[30px] min-[820px]:text-[40px]';

/** Section lede. */
export const LEDE = 'mt-3.5 max-w-[680px] text-[17px] leading-normal text-muted min-[820px]:text-xl';

/** Section vertical padding (§5.1: py-24, py-16 on mobile). */
export const SECTION_PAD = 'py-16 min-[820px]:py-24';

/** Container (§5.1). */
export const CONTAINER = 'mx-auto max-w-6xl px-4 sm:px-6';

/** A link inside a sentence outside .prose: underlined, not colour alone (§18). */
export const INLINE_LINK =
  'font-medium underline decoration-current/40 decoration-1 underline-offset-[0.18em] hover:decoration-current';

/** A standalone “More →” link. */
export const TEXT_LINK = 'inline-flex items-center gap-[3px] font-semibold no-underline hover:underline';
