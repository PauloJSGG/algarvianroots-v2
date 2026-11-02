import type { CourseInfoItem } from './cms';

export interface InfoGroup {
  icon?: string;
  text?: string;
  small?: string;
  link?: { label?: string; url?: string };
}

/**
 * The CMS stores course info as a flat list (icon, text, small_text, hyperlink, icon, …).
 * As in v1, a new group starts at each icon; it also starts when a slot repeats,
 * so lists without icons still render one card per entry.
 */
export function groupInfo(items: CourseInfoItem[]): InfoGroup[] {
  const groups: InfoGroup[] = [];
  let current: InfoGroup = {};
  const flush = () => {
    if (Object.keys(current).length) groups.push(current);
    current = {};
  };
  for (const item of items) {
    const slot = item.type === 'icon' ? 'icon' : item.type === 'text' ? 'text' : item.type === 'small_text' ? 'small' : 'link';
    if (slot === 'icon' || slot in current) flush();
    if (slot === 'link') current.link = item.value as InfoGroup['link'];
    else current[slot] = item.value as string;
  }
  flush();
  return groups;
}
