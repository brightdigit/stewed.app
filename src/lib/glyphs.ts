// Line glyphs for TopicCards, help cards, requirement and package cards (System
// Blueprint designs). Each is the inner markup of a 24 × 24 SVG drawn with
// `stroke: currentColor` (the `.glyph svg` rules in global.css). Decorative only:
// every glyph sits next to a heading that says the same thing.
export const GLYPHS = {
  table: '<rect x="3" y="4.5" width="18" height="15" rx="3"/><path d="M3 9h18M7 13h10M7 16h6"/>',
  alert: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5.5M12 16.2v.3"/>',
  inspector: '<rect x="3" y="4.5" width="18" height="15" rx="3"/><path d="M15 4.5v15M17.5 9h1M17.5 12h1"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2.5"/><path d="M5 16V6a2.5 2.5 0 0 1 2.5-2.5H15"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.4-5.7M20 3.5v4.5h-4.5"/>',
  keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6 10h1.5M9.5 10H11M13 10h1.5M16.5 10H18M6 14h12"/>',
  display: '<rect x="2.5" y="4" width="19" height="12.5" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>',
  hammer: '<path d="m5 19 8.5-8.5M12 5.5l6.5 6.5M10 8.5l5.5-5.5 5.5 5.5-5.5 5.5"/>',
  cloud: '<path d="M7 18.5h10.5a4.2 4.2 0 0 0 .4-8.4A5.6 5.6 0 0 0 7.2 9.4 4.6 4.6 0 0 0 7 18.5z"/>',
  cloudPlus: '<path d="M7 18.5h10.5a4.2 4.2 0 0 0 .4-8.4A5.6 5.6 0 0 0 7.2 9.4 4.6 4.6 0 0 0 7 18.5z"/><path d="M10 14h5M12.5 11.5v5"/>',
  cloudOff: '<path d="M7 18.5h10.5a4.2 4.2 0 0 0 .4-8.4A5.6 5.6 0 0 0 7.2 9.4 4.6 4.6 0 0 0 7 18.5z"/><path d="m4 4 16 16"/>',
  package: '<path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7z"/><path d="M3.5 7 12 11.5 20.5 7M12 11.5v10"/>',
  download: '<path d="M12 4v10m0 0-4-4m4 4 4-4M5 19h14"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 12.5h9L17.5 7"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  warning: '<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17v.3"/>',
  noTracking: '<circle cx="12" cy="12" r="8.5"/><path d="m6 6 12 12"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
} as const;

export type GlyphName = keyof typeof GLYPHS;
