// Public entry point of the CMS data layer. Pages import from here only.

import type { Locale } from '~/i18n/config';
import type { CategoryWithCourses, CmsSource, OfferTile, Review } from './types';

export type * from './types';
export { blogCategories } from './types';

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
 * Categories with their listed courses and custom offers resolved at build time.
 * Categories with neither are left out.
 */
export async function getCategoriesWithCourses(locale: Locale): Promise<CategoryWithCourses[]> {
  const [categories, courses, offers] = await Promise.all([
    cms.getCategories(locale),
    getListedCourses(locale),
    cms.getCustomOffers(),
  ]);
  const withCourses = await Promise.all(
    categories.map(async category => {
      const own = courses.filter(c => c.categoryId === category.id);
      const offerTiles = (
        await Promise.all(
          offers
            .filter(o => o.categoryId === category.id)
            .map(async (o): Promise<OfferTile | null> => {
              const offer = await cms.getCustomOffer(o.slug, locale);
              return offer
                ? { slug: o.slug, name: offer.name || offer.title, description: offer.description, image: offer.images[0] ?? '' }
                : null;
            })
        )
      ).filter((o): o is OfferTile => o !== null);
      const cover = offerTiles.find(o => o.image)?.image || own.find(c => c.image)?.image || '';
      return { ...category, offers: offerTiles, courses: own, cover };
    })
  );
  return withCourses.filter(category => category.offers.length || category.courses.length);
}

/** Reviews for a page, falling back to all reviews when none are linked. */
export async function reviewsOrAll(specific: Promise<Review[]>, locale: Locale) {
  const list = await specific;
  return list.length ? list : cms.getReviews(locale);
}
