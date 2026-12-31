import { describe, it, expect, beforeEach } from 'vitest'
import { CACHE_PREFIX, clearMemoryCache, getCachedQuery, setCachedQuery } from '../cache.js'

function createSessionMock(maxEntries = Infinity) {
  const store = new Map()
  return {
    get length() { return store.size },
    key: idx => [...store.keys()][idx] ?? null,
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => {
      if (!store.has(k) && store.size >= maxEntries) {
        const err = new Error('QuotaExceededError')
        err.name = 'QuotaExceededError'
        throw err
      }
      store.set(k, String(v))
    },
    removeItem: k => { store.delete(k) },
  }
}

describe('sessionStorage query cache with TTL and quota handling', () => {
  beforeEach(() => {
    clearMemoryCache()
  })

  it('caches and restores queries within TTL and expires after TTL', () => {
    const storage = createSessionMock()
    const payload = { records: [{ id: 'NCT1' }], totalCount: 1, retrievedAt: '2026-01-01T00:00:00.000Z' }

    const res = setCachedQuery('intr:pembrolizumab', payload, { now: 1_000, storage })
    expect(res.storedInSession).toBe(true)

    clearMemoryCache() // force read from sessionStorage
    expect(getCachedQuery('intr:pembrolizumab', { now: 1_000 + 60_000, ttlMs: 900_000, storage })).toEqual(payload)

    clearMemoryCache()
    expect(getCachedQuery('intr:pembrolizumab', { now: 1_000 + 900_001, ttlMs: 900_000, storage })).toBeNull()
    expect(storage.getItem(`${CACHE_PREFIX}intr:pembrolizumab`)).toBeNull()
  })

  it('evicts oldest sessionStorage entry on QuotaExceededError and falls back gracefully', () => {
    const storage = createSessionMock(2)
    setCachedQuery('intr:a', { records: [], totalCount: 1 }, { now: 100, storage })
    setCachedQuery('intr:b', { records: [], totalCount: 2 }, { now: 200, storage })

    const third = setCachedQuery('intr:c', { records: [], totalCount: 3 }, { now: 300, storage })
    expect(third.storedInSession).toBe(true)
    expect(storage.getItem(`${CACHE_PREFIX}intr:a`)).toBeNull()
    expect(storage.getItem(`${CACHE_PREFIX}intr:c`)).not.toBeNull()
  })
})
