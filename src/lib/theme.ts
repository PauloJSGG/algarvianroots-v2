import type { BrandColor } from './cms';

// Brand palette from v1 (algarvianroots/src/styles/globals.css). The CMS `color`
// enum picks an accent per course/offer; pages expose it as CSS variables.
const accents: Record<BrandColor, { base: string; dark: string; soft: string }> = {
  green: { base: '#197246', dark: '#0e4228', soft: '#e7f1eb' },
  blue: { base: '#256fa6', dark: '#15476e', soft: '#e6f0f7' },
  yellow: { base: '#d7a82e', dark: '#94721d', soft: '#faf2dc' },
  'yellow-darker': { base: '#94721d', dark: '#6b5214', soft: '#f5edd8' },
  brown: { base: '#61480f', dark: '#423109', soft: '#f1ebdf' },
};

/** Inline style declaring --accent, --accent-dark, --accent-soft and a readable --on-accent. */
export function accentStyle(color: BrandColor | undefined): string {
  const accent = accents[color ?? 'green'] ?? accents.green;
  const onAccent = color === 'yellow' ? '#1d2a22' : '#ffffff';
  return `--accent:${accent.base};--accent-dark:${accent.dark};--accent-soft:${accent.soft};--on-accent:${onAccent}`;
}

// CMS icons are black silhouettes; these filters tint them to a brand colour
// (from v1 CourseItineraryTabs). Used where mask-image would need CORS.
const iconFilters: Record<BrandColor, string> = {
  green: 'brightness(0) saturate(100%) invert(29%) sepia(98%) saturate(445%) hue-rotate(115deg) brightness(92%) contrast(88%)',
  blue: 'brightness(0) saturate(100%) invert(39%) sepia(67%) saturate(629%) hue-rotate(167deg) brightness(91%) contrast(89%)',
  yellow: 'brightness(0) saturate(100%) invert(72%) sepia(48%) saturate(638%) hue-rotate(359deg) brightness(91%) contrast(89%)',
  'yellow-darker': 'brightness(0) saturate(100%) invert(52%) sepia(45%) saturate(800%) hue-rotate(10deg) brightness(90%) contrast(90%)',
  brown: 'brightness(0) saturate(100%) invert(24%) sepia(29%) saturate(1847%) hue-rotate(358deg) brightness(95%) contrast(90%)',
};

export function iconFilter(color: BrandColor | undefined): string {
  return iconFilters[color ?? 'green'] ?? iconFilters.green;
}
