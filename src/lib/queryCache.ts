interface CacheEntry<T> {
  value: T;
  fetchedAt: number;
  expiresAt: number;
}

const cacheStore = new Map<string, CacheEntry<unknown>>();
const inflightRequests = new Map<string, Promise<unknown>>();
const MAX_CACHE_ENTRIES = 250;

export interface FetchWithCacheOptions {
  ttlMs?: number;
  staleWhileRevalidateMs?: number;
  forceRefresh?: boolean;
  onBackgroundRefresh?: (value: unknown) => void;
}

function evictOldestIfFull(): void {
  if (cacheStore.size < MAX_CACHE_ENTRIES) return;
  const now = Date.now();
  for (const [k, entry] of cacheStore) {
    if (entry.expiresAt <= now) cacheStore.delete(k);
  }
  if (cacheStore.size >= MAX_CACHE_ENTRIES) {
    const first = cacheStore.keys().next().value;
    if (first !== undefined) cacheStore.delete(first);
  }
}

export async function fetchWithCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  options?: FetchWithCacheOptions,
): Promise<T> {
  const ttlMs = Math.max(500, options?.ttlMs ?? 15_000);
  const swrMs = Math.max(0, options?.staleWhileRevalidateMs ?? 30_000);
  const now = Date.now();

  if (!options?.forceRefresh) {
    const cached = cacheStore.get(key) as CacheEntry<T> | undefined;
    if (cached) {
      if (now < cached.expiresAt) {
        return cached.value;
      }
      if (now < cached.expiresAt + swrMs) {
        // Return stale value immediately while refreshing once in background
        if (!inflightRequests.has(key)) {
          const refreshPromise = fetcher()
            .then((fresh) => {
              evictOldestIfFull();
              const ts = Date.now();
              cacheStore.set(key, { value: fresh, fetchedAt: ts, expiresAt: ts + ttlMs });
              options?.onBackgroundRefresh?.(fresh);
              return fresh;
            })
            .catch(() => cached.value)
            .finally(() => {
              inflightRequests.delete(key);
            });
          inflightRequests.set(key, refreshPromise);
        }
        return cached.value;
      }
    }
  }

  const existingInflight = inflightRequests.get(key) as Promise<T> | undefined;
  if (existingInflight && !options?.forceRefresh) {
    return existingInflight;
  }

  const pending = fetcher()
    .then((value) => {
      evictOldestIfFull();
      const ts = Date.now();
      cacheStore.set(key, { value, fetchedAt: ts, expiresAt: ts + ttlMs });
      return value;
    })
    .finally(() => {
      inflightRequests.delete(key);
    });

  inflightRequests.set(key, pending);
  return pending;
}

export function invalidateQueryPrefix(prefix: string): number {
  let removed = 0;
  for (const key of cacheStore.keys()) {
    if (key.startsWith(prefix)) {
      cacheStore.delete(key);
      removed += 1;
    }
  }
  return removed;
}

export function clearQueryCache(): void {
  cacheStore.clear();
  inflightRequests.clear();
}

export function getQueryCacheSize(): number {
  return cacheStore.size;
}
