import { LRUCache } from 'lru-cache';

// Pas de "unknown" qui casse des contraintes génériques bancales ailleurs.
const cache = new LRUCache<string, any>({
  max: 500,
  ttl: 60_000 // default 60s
});

export function cacheGet<T>(key: string): T | undefined {
  return cache.get(key) as T | undefined;
}

export function cacheSet<T>(key: string, value: T, ttlMs?: number) {
  cache.set(key, value, { ttl: ttlMs ?? 60_000 });
}