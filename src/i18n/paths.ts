import { defaultLocale, locales, type Locale } from './config';

const prefixPattern = new RegExp(`^/(${locales.filter(l => l !== defaultLocale).join('|')})(?=/|$)`);

/** Strip the locale prefix to get the locale-neutral route (e.g. /pt/courses -> /courses). */
export function stripLocalePrefix(pathname: string): string {
  return pathname.replace(prefixPattern, '') || '/';
}

/** Build a path for a locale (default locale has no prefix). */
export function localePath(locale: Locale, path = '/'): string {
  const route = stripLocalePrefix(path.startsWith('/') ? path : `/${path}`);
  if (locale === defaultLocale) return route;
  return route === '/' ? `/${locale}` : `/${locale}${route}`;
}

/** Switch the current pathname to another locale. */
export function switchLocalePath(pathname: string, locale: Locale): string {
  return localePath(locale, stripLocalePrefix(pathname));
}
