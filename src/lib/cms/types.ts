// Shapes returned by the CMS data layer. They mirror the FireCMS schemas in
// algarvianroots-cms/src/schemas, already resolved (storage paths -> URLs,
// references -> data, locale subcollections merged in).

import type { Locale } from '~/i18n/config';

export type BrandColor = 'green' | 'blue' | 'yellow' | 'yellow-darker' | 'brown';

/** `assets/{id}/locales/{lc}.content[]` — FireCMS oneOf entries. */
export interface AssetContentEntry {
  type: 'text' | 'small_text' | 'images';
  value: string | string[];
}

export interface Category {
  id: string;
  custom_id: string;
  priority: number;
  name: string;
  image: string;
}

export interface CourseSummary {
  id: string;
  custom_id: string;
  title: string;
  image: string;
  color: BrandColor;
  /** "From" price per person; null when the price is on request. */
  price: number | null;
  /** CMS `price_on_request`: show "Price on request" instead of a price. */
  priceOnRequest: boolean;
  priority: number;
  categoryId: string | null;
  /** Page exists but the course is left out of listings. */
  hidden: boolean;
}

/** A custom offer as listed under its category (e.g. the two accommodations). */
export interface OfferTile {
  slug: string;
  name: string;
  description: string;
  image: string;
}

export interface CategoryWithCourses extends Category {
  /** Custom offers in this category (a category can have several, e.g. Accommodation). */
  offers: OfferTile[];
  courses: CourseSummary[];
  /** Photo for the tile (first course photo or the offer's first image); `image` is the pebble emblem. */
  cover: string;
}

export interface CourseInfoItem {
  type: 'icon' | 'text' | 'small_text' | 'hyperlink';
  /** Icon URL for `icon`, text for text types, `{label,url}` for hyperlink. */
  value: string | { label?: string; url?: string };
}

export interface ItineraryRow {
  text: string;
  images: string[];
}

export interface ItinerarySection {
  title: string;
  rows: ItineraryRow[];
}

export interface CollapsedRow {
  title: string;
  text: string;
}

/** A short line with an icon (icon name from components/Icon.astro). */
export interface IconLine {
  icon: string;
  text: string;
}

export interface Course extends CourseSummary {
  meta_description: string;
  meta_tags: string[];
  main_description: { label?: string; text?: string };
  images: string[];
  video: string;
  bar: string;
  map_image: string;
  pluralo_id: string;
  show_pluralo: boolean;
  show_whatsapp: boolean;
  info: CourseInfoItem[];
  collapsed_section: CollapsedRow[];
  /** Lines under the booking buttons; empty -> the page shows generic ones. */
  booking_highlights: IconLine[];
  map_view: ItinerarySection[];
  full_itinerary: ItinerarySection[];
}

export interface CustomOfferSummary {
  id: string;
  custom_id: string;
  slug: string;
  categoryId: string | null;
}

export interface CustomOffer extends CustomOfferSummary {
  color: BrandColor;
  video: string;
  name: string;
  title: string;
  description: string;
  mainDescription: string;
  sectionTitle: string;
  features: string[];
  images: string[];
}

export interface LandingImage {
  id: string;
  image: string;
  title: string;
  description: string;
  priority: number;
}

export interface Review {
  id: string;
  name: string;
  location: string;
  rating: number;
  date: string;
  text: string;
  avatar: string;
  priority: number;
}

/** Blog category slugs (CMS `categories` enum), in display order. */
export const blogCategories = ['general', 'news', 'guides', 'events', 'press_trip', 'fam_trip'] as const;

export interface BlogPost {
  id: string;
  featuredImage: string;
  author: string;
  publishDate: string;
  /** One or more category slugs; never empty (defaults to `general`). */
  categories: string[];
  tags: string[];
  link: string;
  title: string;
  excerpt: string;
  content: string;
  metaDescription: string;
}

/** CMS `trust_items`: highlights in the strip under the hero. */
export interface TrustItem {
  id: string;
  /** Icon name from components/Icon.astro. */
  icon: string;
  /** `rating` shows the average review score before the label. */
  type: 'text' | 'rating';
  label: string;
  order: number;
}

export interface TeamMember {
  id: string;
  name: string;
  order: number;
  image: string;
  linkedin: string;
  role: string;
  bio: string;
  description: string;
}

export interface Partner {
  id: string;
  name: string;
  image: string;
  url: string;
  priority: number;
  /** White/near-white logo on transparency; rendered inverted on light backgrounds. */
  light: boolean;
}

/** Everything the site reads from the CMS. Implemented by Firestore and by demo fixtures. */
export interface CmsSource {
  getAssetContent(customId: string, locale: Locale): Promise<AssetContentEntry[]>;
  getAssetImages(customId: string): Promise<string[]>;
  getCategories(locale: Locale): Promise<Category[]>;
  getCourses(locale: Locale): Promise<CourseSummary[]>;
  getCourse(customId: string, locale: Locale): Promise<Course | null>;
  getCustomOffers(): Promise<CustomOfferSummary[]>;
  getCustomOffer(slug: string, locale: Locale): Promise<CustomOffer | null>;
  getLandingImages(locale: Locale): Promise<LandingImage[]>;
  getReviews(locale: Locale): Promise<Review[]>;
  getReviewsByCourse(customId: string, locale: Locale): Promise<Review[]>;
  getReviewsByOffer(customId: string, locale: Locale): Promise<Review[]>;
  getBlogPosts(locale: Locale): Promise<BlogPost[]>;
  getTeam(locale: Locale): Promise<TeamMember[]>;
  getPartners(): Promise<Partner[]>;
  getTrustItems(locale: Locale): Promise<TrustItem[]>;
}
