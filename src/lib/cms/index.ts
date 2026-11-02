// Public entry point of the CMS data layer. Pages import from here only.

import type { Locale } from '~/i18n/config';
import type { CategoryWithCourses, CmsSource, Review } from './types';

export type * from './types';

const hasFirebase = Boolean(import.meta.env.PUBLIC_PROJECT_ID);

if (!hasFirebase) {
  console.warn('[cms] PUBLIC_PROJECT_ID not set — building with demo fixtures.');
}

export const cms: CmsSource = hasFirebase
  ? (await import('./firestore')).firestoreSource
  : (await import('./fixtures')).fixtureSource;

/** Text value of an `assets` entry's content block (FireCMS oneOf array). */
export async function assetText(customId: string, locale: Locale, index = 0): Promise<string> {
  const entry = (await cms.getAssetContent(customId, locale))[index];
  return typeof entry?.value === 'string' ? entry.value : '';
}

/** Courses shown in listings: active (already filtered) and not hidden. */
export async function getListedCourses(locale: Locale) {
  return (await cms.getCourses(locale)).filter(c => !c.hidden);
}

/**
 * Categories with their listed courses resolved at build time, plus the offer
 * slug when the category links to a custom offer page instead.
 */
export async function getCategoriesWithCourses(locale: Locale): Promise<CategoryWithCourses[]> {
  const [categories, courses, offers] = await Promise.all([
    cms.getCategories(locale),
    getListedCourses(locale),
    cms.getCustomOffers(),
  ]);
  const withCourses = await Promise.all(
    categories.map(async category => {
      const offerSlug = offers.find(o => o.categoryId === category.id)?.slug ?? null;
      const own = courses.filter(c => c.categoryId === category.id);
      const offerImage = offerSlug ? (await cms.getCustomOffer(offerSlug, locale))?.images[0] : undefined;
      return { ...category, offerSlug, courses: own, cover: offerImage || own.find(c => c.image)?.image || '' };
    })
  );
  return withCourses.filter(category => category.offerSlug || category.courses.length);
}

/** Reviews for a page, falling back to all reviews when none are linked. */
export async function reviewsOrAll(specific: Promise<Review[]>, locale: Locale) {
  const list = await specific;
  return list.length ? list : cms.getReviews(locale);
}
