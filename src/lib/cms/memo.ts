// Build-time cache: every page of a static build runs in the same process, so
// shared data (categories, reviews, storage URLs, …) is fetched once.
const cache = new Map<string, Promise<unknown>>();

export function memo<T>(key: string, load: () => Promise<T>): Promise<T> {
  let hit = cache.get(key) as Promise<T> | undefined;
  if (!hit) {
    hit = load();
    cache.set(key, hit);
    // Don't cache failures; let the next caller retry.
    hit.catch(() => cache.delete(key));
  }
  return hit;
}
