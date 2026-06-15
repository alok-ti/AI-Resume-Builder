/**
 * Lightweight Cache Manager for AI Career Coach.
 */

import { CacheEntry } from '@/types/aiCareerCoach';

const cache = new Map<string, CacheEntry<unknown>>();
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes in milliseconds

/**
 * Builds a cache key based on the function type name and its arguments.
 */
export function buildCacheKey(type: string, args: Record<string, any>): string {
  try {
    return `${type}:${JSON.stringify(args)}`;
  } catch {
    return `${type}:${Math.random()}`;
  }
}

/**
 * Retrieves a cached entry if it exists and has not expired.
 */
export function getCache<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;

  const now = Date.now();
  if (now - entry.createdAt > CACHE_TTL_MS) {
    cache.delete(key); // clear expired entry
    return null;
  }

  return entry.data as T;
}

/**
 * Stores a value in the cache.
 */
export function setCache<T>(key: string, data: T): void {
  cache.set(key, {
    data,
    createdAt: Date.now()
  });
}

/**
 * Clears the cache entries completely.
 */
export function clearCache(): void {
  cache.clear();
}
