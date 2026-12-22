const CACHE_PREFIX = 'lg_ai_cache_v1_';
const DEFAULT_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const NEWS_TTL_MS = 1000 * 60 * 30; // 30 minutes

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export function getCachedItem<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEntry<T>;
    if (!parsed || typeof parsed.expiresAt !== 'number' || Date.now() > parsed.expiresAt) {
      localStorage.removeItem(CACHE_PREFIX + key);
      return null;
    }
    return parsed.value;
  } catch {
    return null;
  }
}

export function setCachedItem<T>(key: string, value: T, ttlMs = DEFAULT_TTL_MS): void {
  try {
    const entry: CacheEntry<T> = { value, expiresAt: Date.now() + ttlMs };
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function getNewsCachedItem<T>(key: string): T | null {
  return getCachedItem<T>(`news_${key}`);
}

export function setNewsCachedItem<T>(key: string, value: T): void {
  setCachedItem(`news_${key}`, value, NEWS_TTL_MS);
}
