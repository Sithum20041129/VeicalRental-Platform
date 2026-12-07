/**
 * Lightweight in-memory TTL cache for read-heavy reference data
 * (settings, active cities, global pricing, admin notification summaries).
 *
 * - Safe on Cloudflare Workers (persists across warm isolate requests).
 * - Deduplicates concurrent in-flight fetches for the same key.
 * - Automatically bypassed in Vitest (`NODE_ENV === "test"`) so tests remain
 *   100% deterministic.
 */

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const store = new Map<string, CacheEntry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();

function isCacheDisabled(): boolean {
  return process.env.NODE_ENV === "test" || Boolean(process.env.VITEST);
}

export async function getOrSetCache<T>(
  key: string,
  ttlMs: number,
  loader: () => Promise<T>
): Promise<T> {
  if (isCacheDisabled()) {
    return loader();
  }

  const now = Date.now();
  const hit = store.get(key);
  if (hit && hit.expiresAt > now) {
    return hit.value as T;
  }

  const pending = inflight.get(key);
  if (pending) {
    return pending as Promise<T>;
  }

  const promise = loader()
    .then((value) => {
      store.set(key, { value, expiresAt: Date.now() + ttlMs });
      return value;
    })
    .finally(() => {
      inflight.delete(key);
    });

  inflight.set(key, promise);
  return promise;
}

export function invalidateCache(prefixOrKey: string): void {
  store.delete(prefixOrKey);
  for (const key of store.keys()) {
    if (key.startsWith(`${prefixOrKey}:`)) {
      store.delete(key);
    }
  }
}
