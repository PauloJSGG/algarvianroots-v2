// Build-time cache: every page of a static build runs in the same process, so
// shared data (categories, reviews, storage URLs, …) is fetched once.
// In `astro dev` the process lives on, so entries expire after a few seconds: long
// enough to share data within one page render, short enough that CMS edits and code
// changes to the loaders show up on the next reload.
const DEV_TTL_MS = 5_000;
const cache = new Map<string, { value: Promise<unknown>; at: number }>();

export function memo<T>(key: string, load: () => Promise<T>): Promise<T> {
  const entry = cache.get(key);
  if (entry && !(import.meta.env.DEV && Date.now() - entry.at > DEV_TTL_MS)) {
    return entry.value as Promise<T>;
  }
  const value = load();
  cache.set(key, { value, at: Date.now() });
  // Don't cache failures; let the next caller retry.
  value.catch(() => cache.delete(key));
  return value;
}
