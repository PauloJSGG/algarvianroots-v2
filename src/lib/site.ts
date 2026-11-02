import type { Locale } from '~/i18n/config';

// Business details shared across pages (from v1 BaseLayout / about-us).
export const site = {
  name: 'AlgarvianRoots',
  url: 'https://algarvianroots.com',
  email: 'info@algarvianroots.com',
  phone: '+351 962 792 062',
  whatsapp: '351962792062',
  defaultPluraloGuid: '8da0695e41db15e',
  gaId: 'G-JMZP7L2WNV',
  company: 'Silêncio Místico Unipessoal, Lda',
  nipc: '516015877',
  licence: 'RNAAT n.º 245/2022',
  address: { street: 'Casas da Ribeira n.º 107', postcode: '8300-023', city: 'Silves', country: 'Portugal' },
  mapsUrl: 'https://maps.app.goo.gl/7KUqxpZwmo2FgDWp6',
  social: {
    facebook: 'https://www.facebook.com/algarvianroots/',
    instagram: 'https://www.instagram.com/algarvianroots/',
    google: 'https://www.google.com/search?q=algarvianroots',
  },
} as const;

export function tripadvisorUrl(locale: Locale) {
  return `https://www.tripadvisor.${locale === 'en' ? 'com' : 'pt'}/Attraction_Review-g189122-d23985619-Reviews-AlgarvianRoots-Silves_Faro_District_Algarve.html`;
}

export function whatsappUrl(message: string) {
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`;
}

export function pluraloUrl(guid: string | undefined, locale: Locale) {
  return `https://widget.pluralo.com/?guid=${guid || site.defaultPluraloGuid}${locale === 'pt' ? '&lang=pt' : ''}`;
}
