import { describe, it, expect } from 'vitest'
import { BOOKMARKS_KEY, loadBookmarks, saveBookmarks, toggleBookmarkId } from '../bookmarks.js'

function createMemoryStorage() {
  const store = new Map()
  return {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)) },
    removeItem: k => { store.delete(k) },
  }
}

describe('saved/bookmarked trials persistence', () => {
  it('saves, loads, deduplicates, and removes bookmarks in localStorage', () => {
    const storage = createMemoryStorage()
    expect(loadBookmarks(storage)).toEqual([])

    expect(saveBookmarks(['NCT0001', 'NCT0002', 'NCT0001', ''], storage)).toBe(true)
    expect(loadBookmarks(storage)).toEqual(['NCT0001', 'NCT0002'])

    // Clearing all bookmarks removes the storage key
    expect(saveBookmarks([], storage)).toBe(true)
    expect(storage.getItem(BOOKMARKS_KEY)).toBeNull()
    expect(loadBookmarks(storage)).toEqual([])
  })

  it('toggles bookmark IDs immutably', () => {
    const start = ['NCT0001']
    const added = toggleBookmarkId(start, 'NCT0002')
    expect(added).toEqual(['NCT0002', 'NCT0001'])
    expect(start).toEqual(['NCT0001'])

    const removed = toggleBookmarkId(added, 'NCT0001')
    expect(removed).toEqual(['NCT0002'])
  })

  it('recovers cleanly from corrupted JSON or storage write errors', () => {
    const storage = createMemoryStorage()
    storage.setItem(BOOKMARKS_KEY, '{not-valid-json')
    expect(loadBookmarks(storage)).toEqual([])

    storage.setItem(BOOKMARKS_KEY, JSON.stringify({ not: 'an-array' }))
    expect(loadBookmarks(storage)).toEqual([])

    const throwingStorage = {
      setItem: () => { throw new Error('QuotaExceededError') },
      removeItem: () => { throw new Error('Blocked') },
      getItem: () => { throw new Error('Blocked') },
    }
    expect(loadBookmarks(throwingStorage)).toEqual([])
    expect(saveBookmarks(['NCT0001'], throwingStorage)).toBe(false)
  })
})
