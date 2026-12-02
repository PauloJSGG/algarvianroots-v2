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
  /** Tourism activities operator (RNAAT). */
  licence: 'RNAAT n.º 245/2022',
  /** Travel agency registration (RNAVT). */
  travelAgencyLicence: 'RNAVT nº 13629',
  /** "From" price (EUR per person) for experiences without a real price in the CMS. */
  defaultPriceFrom: 85,
  /** CMS prices below this are placeholders (0, 1, 2, 5…), not real prices. */
  minRealPrice: 10,
  address: { street: 'Casas da Ribeira n.º 107', postcode: '8300-023', city: 'Silves', country: 'Portugal' },
  mapsUrl: 'https://maps.app.goo.gl/7KUqxpZwmo2FgDWp6',
  /** Google search panel with our reviews (copied from the browser). */
  googleReviewsUrl:
    'https://www.google.com/search?sca_esv=2d1dc59392cae2f0&sxsrf=AKL5yDi7mMOjPt0gxcvLqk2pzYPNFzaZnA:1796214863750&q=algavianroots&si=AE1YtOqiKPb2pdLXAi8quZ9vbH4aVq_aX8-3H9iFBLpRNK95c2R65nDVThrqpvIytUI0HTA7oeIOxjnJ86gxcYOcpT7ZO7TTThDjiX0W4yrX2jCWYqCis2o%3D&uds=AE2AFgb4kutdvXPhFoGWZfg-j3pKvFQSwCQjb5iEZdznZUZxZXD0eUnnfuPhdmqfOpG-SjFBujJWDqkQHFs-Cmm2U23aBUoKYAAfqLxz1v1FcDZwLflYc84&sa=X&ved=2ahUKEwjrkJPn3bSYAxV6WqQEHWJhOnIQ3PALegQILxAE&biw=1710&bih=952&dpr=2',
  social: {
    facebook: 'https://www.facebook.com/algarvianroots/',
    instagram: 'https://www.instagram.com/algarvianroots/',
    google: 'https://www.google.com/search?q=algarvianroots',
  },
} as const;

export function tripadvisorUrl(locale: Locale) {
  return `https://www.tripadvisor.${{ en: 'com', pt: 'pt', de: 'de' }[locale]}/Attraction_Review-g189122-d23985619-Reviews-AlgarvianRoots-Silves_Faro_District_Algarve.html`;
}

export function whatsappUrl(message: string) {
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`;
}

export function pluraloUrl(guid: string | undefined, locale: Locale) {
  return `https://widget.pluralo.com/?guid=${guid || site.defaultPluraloGuid}${locale === 'en' ? '' : `&lang=${locale}`}`;
}
