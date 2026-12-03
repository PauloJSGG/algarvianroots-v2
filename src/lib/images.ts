import { getImage, inferRemoteSize } from 'astro:assets';
import { md } from './markdown';

// CMS uploads live in Firebase Storage. Every one the site shows is replaced at build time by a
// resized copy published under /_astro/ (served from Netlify's CDN), so the full-size originals
// and their Firebase URLs never appear in the HTML.

const FIREBASE = 'https://firebasestorage.googleapis.com/';

export const isFirebase = (src: unknown): src is string => typeof src === 'string' && src.startsWith(FIREBASE);

export interface ResizeOptions {
  /** Target width in px (never enlarged past the original). */
  width?: number;
  /** Target height in px; with only a height, the width follows the aspect ratio. */
  height?: number;
  format?: 'webp' | 'avif' | 'jpg' | 'png';
  quality?: number;
  /** Extra widths for a srcset (returned by resizedSet). */
  widths?: number[];
}

// Original dimensions/format per URL, fetched once per build with a few retries (one flaky
// download would otherwise drop the image from the page).
const metaCache = new Map<string, ReturnType<typeof inferRemoteSize>>();
function originalMeta(src: string) {
  let meta = metaCache.get(src);
  if (!meta) {
    meta = (async () => {
      for (let attempt = 1; ; attempt++) {
        try {
          return await inferRemoteSize(src);
        } catch (err) {
          if (attempt >= 3) throw err;
          await new Promise(r => setTimeout(r, 500 * attempt));
        }
      }
    })();
    metaCache.set(src, meta);
  }
  return meta;
}

async function transform(src: string, { width, height, format = 'webp', quality = 75, widths }: ResizeOptions) {
  const meta = await originalMeta(src);
  // SVGs are small vector files: publish them unchanged (Astro won't rasterize them).
  if (meta.format === 'svg') return getImage({ src, width: meta.width, height: meta.height, format: 'svg' });
  // Keep the aspect ratio and never enlarge past the original.
  const ratio = meta.height / meta.width;
  const w = Math.min(meta.width, width ?? (height ? Math.round(height / ratio) : meta.width));
  return getImage({
    src,
    width: w,
    height: Math.round(w * ratio),
    format,
    quality,
    ...(widths ? { widths: widths.filter(x => x < w).concat(w) } : {}),
  });
}

/**
 * Resized build-time copy of a Firebase image. Local and demo images (`/...`) are returned as-is.
 * Returns '' if a Firebase image can't be resized, so callers can skip it rather than leak the original.
 */
export async function resized(src: string | undefined | null, options: ResizeOptions = {}): Promise<string> {
  if (!src) return '';
  if (!isFirebase(src)) return src;
  try {
    return (await transform(src, options)).src;
  } catch (err) {
    console.warn(`[images] Could not resize ${src}:`, err);
    return '';
  }
}

/** Same as `resized`, plus a srcset attribute for the given `widths`. */
async function resizedSet(src: string, options: ResizeOptions): Promise<{ src: string; srcset?: string }> {
  if (!isFirebase(src)) return { src };
  try {
    const image = await transform(src, options);
    return { src: image.src, srcset: image.srcSet.attribute || undefined };
  } catch (err) {
    console.warn(`[images] Could not resize ${src}:`, err);
    return { src: '' };
  }
}

/** Lightbox copy: ~1400px WebP covers the ~900px viewer at 1.5x pixel density. */
export const viewerImage = (src: string) => resized(src, { width: 1400 });

/** Absolute URL of a share-sized JPEG (Open Graph, Twitter cards, JSON-LD). */
export async function shareImage(src: string, site: URL | string | undefined): Promise<string> {
  const path = await resized(src, { width: 1200, format: 'jpg', quality: 80 });
  return path ? new URL(path, site).href : '';
}

/** Deep-copies JSON-LD, swapping every Firebase URL for an absolute share-sized copy. */
export async function withShareImages<T>(value: T, site: URL | string | undefined): Promise<T> {
  if (isFirebase(value)) return (await shareImage(value, site)) as T;
  if (Array.isArray(value)) return (await Promise.all(value.map(v => withShareImages(v, site)))).filter(v => v !== '') as T;
  if (value && typeof value === 'object') {
    const entries = await Promise.all(Object.entries(value).map(async ([k, v]) => [k, await withShareImages(v, site)] as const));
    return Object.fromEntries(entries.filter(([, v]) => v !== '')) as T;
  }
  return value;
}

const IMG_TAG = /<img\b[^>]*>/gi;
const SRC_ATTR = /\ssrc=(["'])(.*?)\1/i;
const decode = (s: string) => s.replace(/&amp;/g, '&');

/**
 * Markdown -> HTML, with every Firebase photo swapped for a resized copy (with srcset).
 * Use with set:html, which accepts the returned promise.
 */
export async function richText(source: string | undefined | null): Promise<string> {
  const html = md(source);
  const tags = [...new Set(html.match(IMG_TAG) ?? [])].filter(tag => isFirebase(decode(tag.match(SRC_ATTR)?.[2] ?? '')));
  if (!tags.length) return html;
  const replacements = await Promise.all(
    tags.map(async tag => {
      const { src, srcset } = await resizedSet(decode(tag.match(SRC_ATTR)![2]), { width: 1400, widths: [480, 800, 1200, 1400] });
      if (!src) return [tag, ''] as const;
      let out = tag.replace(SRC_ATTR, ` src="${src}"`).replace(/\s(srcset|sizes)=(["']).*?\2/gi, '');
      const extra = [
        srcset && `srcset="${srcset}"`,
        srcset && 'sizes="(min-width: 768px) 68ch, 100vw"',
        !/\sloading=/i.test(tag) && 'loading="lazy"',
        !/\sdecoding=/i.test(tag) && 'decoding="async"',
      ].filter(Boolean);
      if (extra.length) out = out.replace(/^<img\b/i, `<img ${extra.join(' ')}`);
      return [tag, out] as const;
    })
  );
  return replacements.reduce((acc, [from, to]) => acc.split(from).join(to), html);
}
