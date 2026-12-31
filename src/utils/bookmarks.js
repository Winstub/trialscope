// LocalStorage persistence for saved / bookmarked trials.

export const BOOKMARKS_KEY = 'trialscope.bookmarks.v1'

export function loadBookmarks(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(BOOKMARKS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return [...new Set(parsed.filter(id => typeof id === 'string' && id.trim().length > 0))]
  } catch {
    return []
  }
}

export function saveBookmarks(ids, storage = globalThis.localStorage) {
  const unique = [...new Set((ids ?? []).filter(id => typeof id === 'string' && id.trim().length > 0))]
  try {
    if (!storage) return true
    if (unique.length === 0) storage.removeItem(BOOKMARKS_KEY)
    else storage.setItem(BOOKMARKS_KEY, JSON.stringify(unique))
    return true
  } catch {
    return false
  }
}

export function toggleBookmarkId(ids, nctId) {
  if (!nctId || typeof nctId !== 'string') return ids
  return ids.includes(nctId) ? ids.filter(id => id !== nctId) : [nctId, ...ids]
}
