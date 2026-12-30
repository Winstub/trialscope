// SessionStorage query result cache with TTL and safe quota-exceeded handling.

export const CACHE_PREFIX = 'trialscope.qcache.v1:'
export const DEFAULT_TTL_MS = 15 * 60 * 1000 // 15 minutes

const memoryCache = new Map()

function cacheKey(key) {
  return `${CACHE_PREFIX}${key}`
}

export function clearMemoryCache() {
  memoryCache.clear()
}

/**
 * Retrieve a cached query result from memory or sessionStorage if within TTL.
 */
export function getCachedQuery(key, { ttlMs = DEFAULT_TTL_MS, now = Date.now(), storage = globalThis.sessionStorage } = {}) {
  const mem = memoryCache.get(key)
  if (mem) {
    if (now - mem.savedAt <= ttlMs) return mem.data
    memoryCache.delete(key)
  }

  if (!storage) return null
  try {
    const raw = storage.getItem(cacheKey(key))
    if (!raw) return null
    const entry = JSON.parse(raw)
    if (!entry || typeof entry.savedAt !== 'number' || !entry.data) {
      storage.removeItem(cacheKey(key))
      return null
    }
    if (now - entry.savedAt > ttlMs) {
      storage.removeItem(cacheKey(key))
      return null
    }
    memoryCache.set(key, entry)
    return entry.data
  } catch {
    return null
  }
}

function evictOldestStorageEntry(storage) {
  try {
    let oldestKey = null
    let oldestTime = Infinity
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i)
      if (!k || !k.startsWith(CACHE_PREFIX)) continue
      try {
        const parsed = JSON.parse(storage.getItem(k) ?? '{}')
        const ts = typeof parsed.savedAt === 'number' ? parsed.savedAt : 0
        if (ts < oldestTime) {
          oldestTime = ts
          oldestKey = k
        }
      } catch {
        oldestKey = k
        oldestTime = -1
        break
      }
    }
    if (oldestKey) {
      storage.removeItem(oldestKey)
      return true
    }
    return false
  } catch {
    return false
  }
}

/**
 * Persist a query result in memory and sessionStorage with automatic quota eviction fallback.
 * Returns { storedInSession: boolean }.
 */
export function setCachedQuery(key, data, { now = Date.now(), storage = globalThis.sessionStorage } = {}) {
  const entry = { savedAt: now, data }
  memoryCache.set(key, entry)

  if (!storage) return { storedInSession: false }
  const fullKey = cacheKey(key)
  let serialized
  try {
    serialized = JSON.stringify(entry)
  } catch {
    return { storedInSession: false }
  }

  // Try writing; on QuotaExceededError evict oldest cached queries and retry up to 5 times.
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      storage.setItem(fullKey, serialized)
      return { storedInSession: true }
    } catch {
      const evicted = evictOldestStorageEntry(storage)
      if (!evicted) return { storedInSession: false }
    }
  }
  return { storedInSession: false }
}
