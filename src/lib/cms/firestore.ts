// Firestore/Storage implementation of the CMS source. Runs at build time only.
// Ported from v1 (algarvianroots/src/firebase/*) with per-build caching and
// locale fallback to English.

import { initializeApp } from 'firebase/app';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  orderBy,
  query,
  where,
  type DocumentData,
  type DocumentReference,
} from 'firebase/firestore/lite';
import { getDownloadURL, getStorage, ref } from 'firebase/storage';
import { defaultLocale, type Locale } from '~/i18n/config';
import { memo } from './memo';
import { site } from '~/lib/site';
import { isLightLogo } from './logoTone';
import type {
  AssetContentEntry,
  BlogPost,
  BrandColor,
  Category,
  CmsSource,
  CollapsedRow,
  Course,
  CourseInfoItem,
  CourseSummary,
  CustomOffer,
  CustomOfferSummary,
  ItineraryRow,
  IconLine,
  ItinerarySection,
  LandingImage,
  Partner,
  Review,
  TeamMember,
  TrustItem,
} from './types';

const app = initializeApp({
  apiKey: import.meta.env.PUBLIC_API_KEY,
  authDomain: import.meta.env.PUBLIC_AUTH_DOMAIN,
  projectId: import.meta.env.PUBLIC_PROJECT_ID,
  storageBucket: import.meta.env.PUBLIC_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.PUBLIC_MESSAGING_SENDER_ID,
  appId: import.meta.env.PUBLIC_APP_ID,
});
const db = getFirestore(app);
const st = getStorage(app);

// ---------- helpers ----------

const str = (value: unknown): string => (typeof value === 'string' ? value : '');
const num = (value: unknown, fallback = 0): number =>
  typeof value === 'number' && !Number.isNaN(value) ? value : fallback;

/** Storage path (or `{path}` object) -> download URL. Cached; never throws. */
const storageUrl = (path: unknown): Promise<string> => {
  const storagePath =
    typeof path === 'string'
      ? path
      : path && typeof path === 'object' && 'path' in path
        ? String((path as { path: unknown }).path)
        : '';
  if (!storagePath.trim()) return Promise.resolve('');
  if (/^https?:\/\//.test(storagePath)) return Promise.resolve(storagePath);
  return memo(`url:${storagePath}`, () =>
    getDownloadURL(ref(st, storagePath)).catch(() => '')
  );
};

const storageUrls = async (paths: unknown): Promise<string[]> =>
  Array.isArray(paths) ? (await Promise.all(paths.map(storageUrl))).filter(Boolean) : [];

/** Id of the document a reference field points to (DocumentReference or FireCMS plain object). */
const refId = (value: unknown): string | null => {
  if (!value || typeof value !== 'object') return null;
  const v = value as { id?: unknown; path?: unknown; referencePath?: unknown };
  if (typeof v.id === 'string') return v.id;
  const path = typeof v.path === 'string' ? v.path : typeof v.referencePath === 'string' ? v.referencePath : '';
  const segments = path.split('/').filter(Boolean);
  return segments.length ? segments[segments.length - 1] : null;
};

const toDocRef = (value: unknown): DocumentReference | null => {
  if (!value || typeof value !== 'object') return null;
  if ('referencePath' in value && typeof (value as { referencePath: unknown }).referencePath === 'string') {
    const [col, ...rest] = (value as { referencePath: string }).referencePath.split('/').filter(Boolean);
    return rest.length ? doc(db, col, rest.join('/')) : null;
  }
  if ('path' in value && 'id' in value) return value as DocumentReference;
  return null;
};

const toIso = (value: unknown): string => {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object' && value !== null) {
    if ('toDate' in value) {
      try {
        return (value as { toDate: () => Date }).toDate().toISOString();
      } catch {
        return '';
      }
    }
    if ('seconds' in value) return new Date((value as { seconds: number }).seconds * 1000).toISOString();
  }
  return '';
};

/** `{col}/{id}/locales/{locale}`, falling back to the default locale when missing. */
const localeDoc = (col: string, id: string, locale: Locale): Promise<DocumentData> =>
  memo(`loc:${col}/${id}/${locale}`, async () => {
    const snap = await getDoc(doc(db, `${col}/${id}/locales/${locale}`));
    if (snap.exists()) return snap.data();
    if (locale === defaultLocale) return {};
    return localeDoc(col, id, defaultLocale);
  });

/** Icon document reference -> icon image URL. */
const iconUrl = (iconRef: unknown): Promise<string> => {
  const docRef = toDocRef(iconRef);
  if (!docRef) return Promise.resolve('');
  return memo(`icon:${docRef.path}`, async () => {
    try {
      const snap = await getDoc(docRef);
      return storageUrl(snap.data()?.icon);
    } catch {
      return '';
    }
  });
};

const brandColors: readonly BrandColor[] = ['green', 'blue', 'yellow', 'yellow-darker', 'brown'];

/** CMS color enum value (older docs may hold `text-green`, `blue-darker`, …) -> BrandColor. */
const normalizeColor = (value: unknown): BrandColor => {
  const color = str(value).replace(/^text-/, '');
  if (brandColors.includes(color as BrandColor)) return color as BrandColor;
  const base = color.replace(/-darker$/, '');
  return brandColors.includes(base as BrandColor) ? (base as BrandColor) : 'green';
};

/** Prices aren't maintained everywhere in the CMS; missing or placeholder values (< 10) -> the default "from" price. */
const coursePrice = (value: unknown): number =>
  typeof value === 'number' && value >= site.minRealPrice ? value : site.defaultPriceFrom;

/** CMS array of { icon, text } maps -> lines with text. */
const iconLines = (value: unknown): IconLine[] =>
  Array.isArray(value)
    ? value
        .map(v => ({ icon: str(v?.icon) || 'check', text: str(v?.text).trim() }))
        .filter(l => l.text)
    : [];

/** `categories` (array) with fallback to the legacy single `category`; never empty. */
const blogCategoriesOf = (data: DocumentData): string[] => {
  const list = Array.isArray(data.categories) ? data.categories : [data.category];
  const slugs = [...new Set(list.map(str).map(s => s.trim()).filter(Boolean))];
  return slugs.length ? slugs : ['general'];
};

const deriveAvatar = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

// ---------- course resolution ----------

const resolveRows = async (rows: unknown): Promise<ItineraryRow[]> => {
  if (!Array.isArray(rows)) return [];
  const resolved = await Promise.all(
    rows.map(async (row: { text?: unknown; images?: unknown }) => ({
      text: str(row?.text),
      images: Array.isArray(row?.images)
        ? (await Promise.all(row.images.map(iconUrl))).filter(Boolean)
        : [],
    }))
  );
  return resolved.filter(row => row.text || row.images.length);
};

const resolveSections = async (items: unknown): Promise<ItinerarySection[]> => {
  if (!Array.isArray(items)) return [];
  return Promise.all(
    items.map(async (item: { title?: unknown; rows?: unknown[]; text?: unknown; images?: unknown }) => ({
      title: str(item?.title),
      // Legacy entries stored text/images directly on the section.
      rows: await resolveRows(
        Array.isArray(item?.rows) && item.rows.length ? item.rows : [{ text: item?.text, images: item?.images }]
      ),
    }))
  );
};

const resolveInfo = async (info: unknown): Promise<CourseInfoItem[]> => {
  if (!Array.isArray(info)) return [];
  const items = await Promise.all(
    info.map(async (item: { type?: string; value?: unknown }): Promise<CourseInfoItem | null> => {
      switch (item?.type) {
        case 'icon':
          return { type: 'icon', value: await iconUrl(item.value) };
        case 'image':
          return { type: 'icon', value: await storageUrl(item.value) };
        case 'hyperlink':
          return { type: 'hyperlink', value: (item.value as { label?: string; url?: string }) || {} };
        case 'text':
        case 'small_text':
          return { type: item.type, value: str(item.value) };
        default:
          return null;
      }
    })
  );
  return items.filter((item): item is CourseInfoItem => item !== null && item.value !== '');
};

const collapsedRows = (data: DocumentData): CollapsedRow[] => {
  const rows = data?.collapsed_section?.rows;
  if (!Array.isArray(rows)) return [];
  return rows
    .map((row: { title?: unknown; text?: unknown }) => ({ title: str(row?.title), text: str(row?.text) }))
    .filter(row => row.title || row.text);
};

// ---------- raw collections (fetched once per build) ----------

const rawCourses = () =>
  memo('raw:courses', async () => {
    const snap = await getDocs(query(collection(db, 'courses'), where('active', '==', true)));
    return snap.docs.map(d => ({ id: d.id, data: d.data() }));
  });

const rawOffers = () =>
  memo('raw:offers', async () => {
    const snap = await getDocs(collection(db, 'custom_offers'));
    return snap.docs.map(d => ({ id: d.id, data: d.data() }));
  });

const rawReviews = (locale: Locale) =>
  memo(`raw:reviews:${locale}`, async () => {
    const snap = await getDocs(query(collection(db, 'reviews'), where('active', '==', true)));
    const reviews = await Promise.all(
      snap.docs.map(async d => {
        const data = d.data();
        const loc = await localeDoc('reviews', d.id, locale);
        if (!loc.name || !loc.text) return null;
        const name = String(loc.name);
        // `avatar` is meant for initials; some docs hold a full name, so only short values win.
        const avatarOverride = str(data.avatar).trim();
        const review: Review = {
          id: d.id,
          name,
          location: str(loc.location),
          rating: num(data.rating, 5),
          date: toIso(data.date),
          text: String(loc.text),
          avatar: avatarOverride && avatarOverride.length <= 3 ? avatarOverride : deriveAvatar(name),
          priority: num(data.priority),
        };
        return {
          review,
          courseIds: (Array.isArray(data.courses) ? data.courses : []).map(refId),
          offerIds: (Array.isArray(data.custom_offers) ? data.custom_offers : []).map(refId),
        };
      })
    );
    return reviews
      .filter(r => r !== null)
      .sort(
        (a, b) =>
          b.review.priority - a.review.priority ||
          new Date(b.review.date).getTime() - new Date(a.review.date).getTime()
      );
  });

// ---------- source ----------

export const firestoreSource: CmsSource = {
  getAssetContent: (customId, locale) =>
    memo(`asset:${customId}:${locale}`, async () => {
      const snap = await getDocs(query(collection(db, 'assets'), where('custom_id', '==', customId)));
      if (snap.empty) return [];
      const data = await localeDoc('assets', snap.docs[0].id, locale);
      if (!Array.isArray(data.content)) return [];
      return Promise.all(
        (data.content as AssetContentEntry[]).map(async entry =>
          entry?.type === 'images' ? { ...entry, value: await storageUrls(entry.value) } : entry
        )
      );
    }),

  getAssetImages: customId =>
    memo(`assetImages:${customId}`, async () => {
      const snap = await getDocs(query(collection(db, 'assets'), where('custom_id', '==', customId)));
      return snap.empty ? [] : storageUrls(snap.docs[0].data().images);
    }),

  getCategories: locale =>
    memo(`categories:${locale}`, async () => {
      const snap = await getDocs(collection(db, 'categories'));
      const categories = await Promise.all(
        snap.docs
          .filter(d => d.data().active === true)
          .map(async (d): Promise<Category> => {
            const data = d.data();
            const loc = await localeDoc('categories', d.id, locale);
            return {
              id: d.id,
              custom_id: str(data.custom_id),
              priority: num(data.priority),
              name: str(loc.name),
              image: await storageUrl(data.image),
            };
          })
      );
      return categories.sort((a, b) => a.priority - b.priority);
    }),

  getCourses: locale =>
    memo(`courses:${locale}`, async () => {
      const courses = await Promise.all(
        (await rawCourses()).map(async ({ id, data }): Promise<CourseSummary> => {
          const loc = await localeDoc('courses', id, locale);
          return {
            id,
            custom_id: str(data.custom_id),
            title: str(loc.title) || str(data.custom_id),
            image: await storageUrl(data.image),
            color: normalizeColor(data.color),
            price: data.price_on_request === true ? null : coursePrice(data.price),
            priceOnRequest: data.price_on_request === true,
            priority: num(data.priority),
            categoryId: refId(data.category_reference),
            hidden: data.hidden === true,
          };
        })
      );
      return courses.filter(c => c.custom_id).sort((a, b) => b.priority - a.priority);
    }),

  getCourse: (customId, locale) =>
    memo(`course:${customId}:${locale}`, async () => {
      const raw = (await rawCourses()).find(c => c.data.custom_id === customId);
      if (!raw) return null;
      const { id, data } = raw;
      const loc = await localeDoc('courses', id, locale);
      const [image, images, video, bar, map_image, info, map_view, full_itinerary] = await Promise.all([
        storageUrl(data.image),
        storageUrls(data.images),
        storageUrl(data.video),
        storageUrl(data.bar),
        storageUrl(data.map_image),
        resolveInfo(loc.info),
        resolveSections(loc.map_view),
        resolveSections(loc.full_itinerary),
      ]);
      const course: Course = {
        id,
        custom_id: customId,
        title: str(loc.title) || customId,
        image,
        color: normalizeColor(data.color),
        price: data.price_on_request === true ? null : coursePrice(data.price),
        priceOnRequest: data.price_on_request === true,
        priority: num(data.priority),
        categoryId: refId(data.category_reference),
        hidden: data.hidden === true,
        meta_description: str(loc.meta_description),
        meta_tags: Array.isArray(loc.meta_tags) ? loc.meta_tags.filter(Boolean) : [],
        main_description: loc.main_description || {},
        images,
        video,
        bar,
        map_image,
        pluralo_id: str(data.pluralo_id),
        show_pluralo: data.show_pluralo === true,
        show_whatsapp: data.show_whatsapp === true,
        info,
        collapsed_section: collapsedRows(loc),
        booking_highlights: iconLines(loc.booking_highlights),
        map_view,
        full_itinerary,
      };
      return course;
    }),

  getCustomOffers: () =>
    memo('offers', async () => {
      // A category can hold several offers (e.g. Accommodation: Casa Simões + Quinta Simões).
      const result: CustomOfferSummary[] = [];
      for (const { id, data } of await rawOffers()) {
        if (data.hidden || !data.custom_id) continue;
        result.push({ id, custom_id: data.custom_id, slug: offerSlug(data.custom_id), categoryId: refId(data.category_reference) });
      }
      return result;
    }),

  getCustomOffer: (slug, locale) =>
    memo(`offer:${slug}:${locale}`, async () => {
      const summary = (await firestoreSource.getCustomOffers()).find(o => o.slug === slug);
      const raw = summary && (await rawOffers()).find(o => o.id === summary.id);
      if (!summary || !raw) return null;
      const loc = await localeDoc('custom_offers', raw.id, locale);
      const offer: CustomOffer = {
        ...summary,
        color: normalizeColor(raw.data.color),
        video: await storageUrl(raw.data.video),
        images: await storageUrls(raw.data.images),
        name: str(loc.name),
        title: str(loc.title),
        description: str(loc.description),
        mainDescription: str(loc.mainDescription),
        sectionTitle: str(loc.sectionTitle),
        features: Array.isArray(loc.features) ? loc.features.filter(Boolean) : [],
      };
      return offer;
    }),

  getLandingImages: locale =>
    memo(`landing:${locale}`, async () => {
      const snap = await getDocs(query(collection(db, 'images_landing'), where('active', '==', true)));
      const images = await Promise.all(
        snap.docs.map(async (d): Promise<LandingImage> => {
          const data = d.data();
          const loc = await localeDoc('images_landing', d.id, locale);
          return {
            id: d.id,
            image: await storageUrl(data.image),
            title: str(loc.title),
            description: str(loc.description),
            priority: num(data.priority),
          };
        })
      );
      return images.filter(i => i.image).sort((a, b) => a.priority - b.priority);
    }),

  getReviews: async locale => (await rawReviews(locale)).map(r => r.review),

  getReviewsByCourse: async (customId, locale) => {
    const course = (await rawCourses()).find(c => c.data.custom_id === customId);
    if (!course) return [];
    return (await rawReviews(locale)).filter(r => r.courseIds.includes(course.id)).map(r => r.review);
  },

  getReviewsByOffer: async (customId, locale) => {
    const offer = (await rawOffers()).find(o => o.data.custom_id === customId);
    if (!offer) return [];
    return (await rawReviews(locale)).filter(r => r.offerIds.includes(offer.id)).map(r => r.review);
  },

  getBlogPosts: locale =>
    memo(`blog:${locale}`, async () => {
      const snap = await getDocs(
        query(collection(db, 'blog'), where('published', '==', true), orderBy('publishDate', 'desc'))
      );
      return Promise.all(
        snap.docs.map(async (d): Promise<BlogPost> => {
          const data = d.data();
          const loc = await localeDoc('blog', d.id, locale);
          return {
            id: d.id,
            featuredImage: await storageUrl(data.featuredImage),
            author: str(data.author),
            publishDate: toIso(data.publishDate) || new Date().toISOString(),
            categories: blogCategoriesOf(data),
            tags: Array.isArray(data.tags) ? data.tags : [],
            link: str(data.link),
            title: str(loc.title),
            excerpt: str(loc.excerpt),
            content: str(loc.content),
            metaDescription: str(loc.metaDescription),
          };
        })
      );
    }),

  getTeam: locale =>
    memo(`team:${locale}`, async () => {
      const snap = await getDocs(query(collection(db, 'team'), orderBy('order', 'asc')));
      return Promise.all(
        snap.docs
          .filter(d => d.data().active !== false)
          .map(async (d): Promise<TeamMember> => {
            const data = d.data();
            const loc = await localeDoc('team', d.id, locale);
            return {
              id: d.id,
              name: str(data.name),
              order: num(data.order),
              image: await storageUrl(data.image),
              linkedin: str(data.linkedin),
              role: str(loc.role),
              bio: str(loc.bio),
              description: str(loc.description),
            };
          })
      );
    }),

  getPartners: () =>
    memo('partners', async () => {
      const snap = await getDocs(collection(db, 'partners'));
      const partners = await Promise.all(
        snap.docs.map(async (d): Promise<Partner> => {
          const image = await storageUrl(d.data().image);
          return {
            id: d.id,
            name: str(d.data().custom_id),
            url: str(d.data().url),
            priority: num(d.data().priority),
            image,
            light: await isLightLogo(image),
          };
        })
      );
      return partners.filter(p => p.image).sort((a, b) => a.priority - b.priority);
    }),

  // Small collection: filter/sort in memory to avoid needing a composite index.
  // Empty or unreadable -> [] and TrustStrip falls back to its built-in items.
  getTrustItems: locale =>
    memo(`trust:${locale}`, async () => {
      try {
        const snap = await getDocs(collection(db, 'trust_items'));
        const items = await Promise.all(
          snap.docs
            .filter(d => d.data().active !== false)
            .map(async (d): Promise<TrustItem> => {
              const data = d.data();
              const loc = await localeDoc('trust_items', d.id, locale);
              return {
                id: d.id,
                icon: str(data.icon) || 'check',
                type: data.type === 'rating' ? 'rating' : 'text',
                label: str(loc.label),
                order: num(data.order),
              };
            })
        );
        return items.filter(i => i.label).sort((a, b) => a.order - b.order);
      } catch (err) {
        console.warn('[cms] Could not load trust_items, using built-in trust strip:', err);
        return [];
      }
    }),
};

/** URL slug for an offer: underscores become dashes (accommodation_farm -> accommodation-farm). */
export function offerSlug(customId: string): string {
  return customId.replace(/_/g, '-');
}
