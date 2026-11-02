// Adding a locale from the CMS enum (es, de) = add it here, in astro.config.mjs and in ui.ts.
export const locales = ['en', 'pt'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'en';

export const htmlLang: Record<Locale, string> = { en: 'en', pt: 'pt-PT' };
export const intlLocale: Record<Locale, string> = { en: 'en-GB', pt: 'pt-PT' };

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (locales as readonly string[]).includes(value);
}

/** URL segment for [...locale]; undefined omits the prefix for the default locale. */
export function getLocaleParam(locale: Locale): string | undefined {
  return locale === defaultLocale ? undefined : locale;
}

export function getLocaleStaticPaths() {
  return locales.map(locale => ({
    params: { locale: getLocaleParam(locale) },
    props: { locale },
  }));
}
