import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fetchAllStudies, aggregateStudies, FetchAbortedError, SEARCH_FIELDS } from '../utils/api.js'
import { getCachedQuery, setCachedQuery } from '../utils/cache.js'
import { loadBookmarks, saveBookmarks, toggleBookmarkId } from '../utils/bookmarks.js'
import {
  NUMERIC_SORTS,
  applyFilters,
  buildUrlSearch,
  getTabFilters,
  normalizeFilters,
  readUrlState,
  searchKey,
  sortRows,
  updateTabFilters,
} from '../utils/filters.js'
import { SEARCH_COLORS } from '../utils/constants.js'
import { siteTerm } from '../utils/targetResolve.js'

export const MAX_SEARCHES = 10
const MAX_HISTORY = 8
const HISTORY_KEY = 'trialscope.history.v1'
const INITIAL_PROGRESS = { loaded: 0, total: 0, page: 0, retry: null, phase: null }

function loadHistory() {
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]')
    return Array.isArray(raw)
      ? raw
          .filter(h => h && typeof h.query === 'string' && h.query.trim() && Object.hasOwn(SEARCH_FIELDS, h.field))
          .slice(0, MAX_HISTORY)
      : []
  } catch {
    return []
  }
}

function buildEntry({ id, key, search, data, streaming = false }) {
  return {
    id,
    key,
    query: search.query,
    field: search.field,
    records: data.records,
    stats: aggregateStudies(data.records),
    totalCount: data.totalCount,
    truncated: Boolean(data.truncated),
    incomplete: data.incomplete ?? null,
    profile: data.profile ?? null,
    siteQuery: data.profile ? siteTerm(data.profile) : null,
    retrievedAt: data.retrievedAt ?? new Date().toISOString(),
    streaming,
    color: SEARCH_COLORS[(id - 1) % SEARCH_COLORS.length],
  }
}

/**
 * Manages live searches, progressive page streaming, parallel URL restoration,
 * sessionStorage TTL caching, per-tab independent filters/sort, bookmarks,
 * and browser history pushState/popstate sync.
 */
export default function useTrialSearches() {
  const [boot] = useState(() => readUrlState())
  const [searches, setSearches]         = useState([])
  const [activeTab, setActiveTab]       = useState(null) // search id (number) | 'compare' | null
  const [activeView, setActiveView]     = useState(() => boot.view) // 'overview' | 'geography' | 'trials' | 'compare'
  const [loading, setLoading]           = useState(() => boot.searches.length > 0)
  const [pending, setPending]           = useState(() => boot.searches[0] ?? null)
  const [progress, setProgress]         = useState(INITIAL_PROGRESS)
  const [error, setError]               = useState(null)
  const [notice, setNotice]             = useState(null)
  const [history, setHistory]           = useState(loadHistory)
  const [filtersByTab, setFiltersByTab] = useState({})
  const [sortByTab, setSortByTab]       = useState({})
  const [bookmarks, setBookmarks]       = useState(loadBookmarks)
  const [lastSearchId, setLastSearchId] = useState(null)
  const [ready, setReady]               = useState(() => boot.searches.length === 0)

  const searchesRef     = useRef([])
  const abortRef        = useRef(null)
  const tokenRef        = useRef(0)
  const idRef           = useRef(1)
  const restoreRef      = useRef(0)
  const skipPushRef     = useRef(false)
  const prevUrlRef      = useRef(window.location.search)

  const upsertEntry = useCallback((entry) => {
    const exists = searchesRef.current.some(s => s.id === entry.id)
    const next = exists
      ? searchesRef.current.map(s => (s.id === entry.id ? entry : s))
      : [...searchesRef.current, entry]
    searchesRef.current = next
    setSearches(next)
    return next
  }, [])

  const runSearch = useCallback(async (search, { refresh = false } = {}) => {
    if (!search.query.trim()) return null
    const key = searchKey(search)
    const existing = searchesRef.current.find(s => s.key === key)
    if (existing && !refresh) {
      tokenRef.current++
      abortRef.current?.abort()
      setLoading(false)
      setActiveTab(existing.id)
      setLastSearchId(existing.id)
      setActiveView(v => (v === 'compare' ? 'overview' : v))
      setError(null)
      setNotice(null)
      return existing
    }
    if (!existing && searchesRef.current.length >= MAX_SEARCHES) return null

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    const token = ++tokenRef.current

    setPending(search)
    setLoading(true)
    setError(null)
    setNotice(null)
    setProgress(INITIAL_PROGRESS)

    const assignedId = existing?.id ?? idRef.current++

    try {
      let data = refresh ? null : getCachedQuery(key)
      let activatedOnStream = false

      if (!data) {
        data = await fetchAllStudies(search.query, {
          field: search.field,
          signal: controller.signal,
          onProgress: p => {
            if (token === tokenRef.current) {
              setProgress({
                loaded: p.loaded,
                total: p.total,
                page: p.page,
                retry: p.retry ?? null,
                phase: p.phase ?? null,
              })
            }
          },
          onPage: partial => {
            if (token !== tokenRef.current || !partial.records.length) return
            const partialEntry = buildEntry({
              id: assignedId,
              key,
              search,
              data: {
                records: partial.records,
                totalCount: partial.totalCount,
                truncated: false,
                incomplete: null,
                profile: partial.profile ?? null,
                retrievedAt: new Date().toISOString(),
              },
              streaming: true,
            })
            const next = upsertEntry(partialEntry)
            if (!activatedOnStream && !existing) {
              activatedOnStream = true
              if (next.length >= 2) {
                setActiveTab('compare')
                setActiveView('compare')
              } else {
                setActiveTab(assignedId)
                setLastSearchId(assignedId)
                setActiveView(v => (v === 'compare' ? 'overview' : v))
              }
            }
          },
        })
      }

      if (token !== tokenRef.current) return null

      if (!data.incomplete && data.records.length) {
        setCachedQuery(key, data)
      }

      if (data.records.length === 0) {
        setNotice(search)
        return null
      }

      const finalEntry = buildEntry({
        id: assignedId,
        key,
        search,
        data,
        streaming: false,
      })
      if (existing && !searchesRef.current.some(s => s.id === assignedId)) return null
      const next = upsertEntry(finalEntry)

      if (!existing && !activatedOnStream) {
        if (next.length >= 2) {
          setActiveTab('compare')
          setActiveView('compare')
        } else {
          setActiveTab(assignedId)
          setLastSearchId(assignedId)
          setActiveView(v => (v === 'compare' ? 'overview' : v))
        }
      }

      setHistory(prev => [
        { query: search.query, field: search.field },
        ...prev.filter(h => searchKey(h) !== key),
      ].slice(0, MAX_HISTORY))

      return finalEntry
    } catch (err) {
      if (err instanceof FetchAbortedError || token !== tokenRef.current) return null
      setError({ message: err.message ?? 'An unexpected error occurred.', search, refresh })
      return null
    } finally {
      if (token === tokenRef.current) setLoading(false)
    }
  }, [upsertEntry])

  const stopSearch = useCallback(() => {
    restoreRef.current++
    tokenRef.current++
    abortRef.current?.abort()
  }, [])

  // Parallel restore of shared multi-query URLs (and popstate sync when URL contains new queries)
  const restoreFromUrlState = useCallback(async (urlState) => {
    if (!urlState.searches.length) {
      stopSearch()
      searchesRef.current = []
      setSearches([])
      setActiveTab(null)
      setActiveView('overview')
      setError(null)
      setNotice(null)
      setLoading(false)
      setReady(true)
      return
    }

    const restore = ++restoreRef.current
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setLoading(true)
    setPending(urlState.searches[0])
    setError(null)
    setNotice(null)
    setProgress(INITIAL_PROGRESS)

    // Pre-assign stable IDs in URL order and reuse already-loaded searches when navigating back/forward
    const existingByKey = new Map(searchesRef.current.map(s => [s.key, s]))
    const jobs = urlState.searches.map(search => {
      const key = searchKey(search)
      const ex = existingByKey.get(key)
      return { search, key, existing: ex, id: ex?.id ?? idRef.current++ }
    })

    const progressMap = new Map()
    const emitAggProgress = () => {
      let loaded = 0
      let total = 0
      let page = 0
      let retry = null
      let phase = null
      for (const p of progressMap.values()) {
        loaded += p.loaded ?? 0
        total += p.total ?? 0
        page += p.page ?? 0
        if (p.retry) retry = p.retry
        if (p.phase) phase = p.phase
      }
      setProgress({ loaded, total, page, retry, phase })
    }

    const results = await Promise.all(
      jobs.map(async job => {
        if (job.existing) return job.existing
        const cached = getCachedQuery(job.key)
        if (cached && cached.records?.length) {
          return buildEntry({ id: job.id, key: job.key, search: job.search, data: cached, streaming: false })
        }
        try {
          const data = await fetchAllStudies(job.search.query, {
            field: job.search.field,
            signal: controller.signal,
            onProgress: p => {
              if (restore !== restoreRef.current) return
              progressMap.set(job.key, p)
              emitAggProgress()
            },
          })
          if (restore !== restoreRef.current) return null
          if (!data.incomplete && data.records.length) setCachedQuery(job.key, data)
          if (!data.records.length) return null
          return buildEntry({ id: job.id, key: job.key, search: job.search, data, streaming: false })
        } catch (err) {
          if (err instanceof FetchAbortedError || restore !== restoreRef.current) return null
          setError({ message: err.message ?? 'An unexpected error occurred.', search: job.search, refresh: false })
          return null
        }
      }),
    )

    if (restore !== restoreRef.current) return

    const entries = results.filter(Boolean)
    searchesRef.current = entries
    setSearches(entries)

    if (entries.length === 0) {
      setActiveTab(null)
      setActiveView('overview')
      if (!error) setNotice(urlState.searches[0])
    } else {
      const wantCompare = entries.length >= 2 && (urlState.tab === 'compare' || urlState.view === 'compare' || urlState.tab === null)
      if (wantCompare) {
        setActiveTab('compare')
        setActiveView('compare')
        setLastSearchId(entries[0].id)
      } else {
        const idx = urlState.tab !== null && /^\d+$/.test(urlState.tab) ? Number(urlState.tab) : entries.length - 1
        const chosen = entries[idx] ?? entries.at(-1)
        setActiveTab(chosen.id)
        setLastSearchId(chosen.id)
        setActiveView(urlState.view === 'compare' ? 'overview' : urlState.view)
        setFiltersByTab(prev => ({ ...prev, [chosen.id]: normalizeFilters(urlState.filters) }))
        if (urlState.sort) {
          setSortByTab(prev => ({ ...prev, [chosen.id]: { sort: urlState.sort, dir: urlState.dir } }))
        }
      }
    }

    setLoading(false)
    setReady(true)
  }, [stopSearch, error])

  // Initial URL restore on mount
  useEffect(() => {
    if (!boot.searches.length) return
    skipPushRef.current = true
    queueMicrotask(() => { restoreFromUrlState(boot) })
    return stopSearch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boot])

  // Browser back / forward (popstate) support
  useEffect(() => {
    function onPopState() {
      const urlState = readUrlState(window.location.search)
      skipPushRef.current = true
      prevUrlRef.current = window.location.search

      // Fast path when all URL queries are already loaded in memory
      const curKeys = searchesRef.current.map(s => s.key)
      const wantKeys = urlState.searches.map(searchKey)
      const sameSet =
        curKeys.length === wantKeys.length &&
        wantKeys.every((k, i) => curKeys[i] === k)

      if (sameSet) {
        if (searchesRef.current.length === 0) {
          setActiveTab(null)
          setActiveView('overview')
        } else if (urlState.tab === 'compare' || urlState.view === 'compare') {
          setActiveTab('compare')
          setActiveView('compare')
        } else {
          const idx = urlState.tab !== null && /^\d+$/.test(urlState.tab) ? Number(urlState.tab) : 0
          const chosen = searchesRef.current[idx] ?? searchesRef.current[0]
          setActiveTab(chosen.id)
          setLastSearchId(chosen.id)
          setActiveView(urlState.view === 'compare' ? 'overview' : urlState.view)
          setFiltersByTab(prev => ({ ...prev, [chosen.id]: normalizeFilters(urlState.filters) }))
          setSortByTab(prev => ({ ...prev, [chosen.id]: { sort: urlState.sort, dir: urlState.dir } }))
        }
      } else {
        restoreFromUrlState(urlState)
      }
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [restoreFromUrlState])

  // Resolve active search entry, current tab filters, and sort
  const activeSearchId = typeof activeTab === 'number'
    ? activeTab
    : (searches.find(s => s.id === lastSearchId)?.id ?? searches[0]?.id ?? null)

  const activeResult = searches.find(s => s.id === activeSearchId) ?? null
  const showCompare  = activeView === 'compare' || activeTab === 'compare'

  const filters = useMemo(
    () => getTabFilters(filtersByTab, activeSearchId),
    [filtersByTab, activeSearchId],
  )

  const setFilters = useCallback(updater => {
    if (activeSearchId === null) return
    setFiltersByTab(prev => updateTabFilters(prev, activeSearchId, updater))
  }, [activeSearchId])

  const tabSort = sortByTab[activeSearchId] ?? { sort: null, dir: 'desc' }
  const sort = tabSort.sort
  const dir  = tabSort.dir

  // Sync URL with pushState (using replaceState for text-only typing tweaks or initial hydration)
  useEffect(() => {
    if (!ready) return
    const tab = showCompare ? 'compare' : searches.findIndex(s => s.id === activeSearchId)
    const qs = buildUrlSearch({
      searches,
      tab: tab === -1 ? null : tab,
      view: showCompare ? 'compare' : activeView,
      filters,
      sort,
      dir,
    })
    if (qs !== window.location.search) {
      const nextUrl = `${window.location.pathname}${qs}${window.location.hash}`
      const prevParams = new URLSearchParams(prevUrlRef.current)
      const nextParams = new URLSearchParams(qs)
      const prevTq = prevParams.get('tq') ?? ''
      const nextTq = nextParams.get('tq') ?? ''
      prevParams.delete('tq')
      nextParams.delete('tq')
      const onlyTextChanged = prevParams.toString() === nextParams.toString() && prevTq !== nextTq

      if (skipPushRef.current || onlyTextChanged) {
        window.history.replaceState(null, '', nextUrl)
      } else {
        window.history.pushState(null, '', nextUrl)
      }
      prevUrlRef.current = qs
    }
    skipPushRef.current = false
    document.title = searches.length
      ? `${searches.map(s => s.query).join(' vs ')} — TrialScope`
      : 'TrialScope — ClinicalTrials.gov Analytics'
  }, [ready, searches, activeSearchId, showCompare, activeView, filters, sort, dir])

  function cancelLoading() {
    stopSearch()
    if (!ready) {
      const list = searchesRef.current
      if (list.length >= 2) {
        setActiveTab('compare')
        setActiveView('compare')
      } else {
        setActiveTab(list[0]?.id ?? null)
        setActiveView('overview')
      }
    }
    setLoading(false)
    setReady(true)
  }

  function selectTab(tab) {
    if (tab === 'compare') {
      setActiveTab('compare')
      setActiveView('compare')
      return
    }
    setActiveTab(tab)
    setLastSearchId(tab)
    if (activeView === 'compare') setActiveView('overview')
  }

  function selectView(view) {
    setActiveView(view)
    if (view === 'compare') {
      setActiveTab('compare')
    } else if (activeTab === 'compare' || activeTab === null) {
      const targetId = searches.find(s => s.id === lastSearchId)?.id ?? searches[0]?.id ?? null
      setActiveTab(targetId)
    }
  }

  function removeSearch(id) {
    const next = searchesRef.current.filter(s => s.id !== id)
    searchesRef.current = next
    setSearches(next)
    setFiltersByTab(prev => {
      const copy = { ...prev }
      delete copy[id]
      return copy
    })
    setSortByTab(prev => {
      const copy = { ...prev }
      delete copy[id]
      return copy
    })
    if (!next.length) {
      setActiveTab(null)
      setActiveView('overview')
    } else if (next.length === 1) {
      setActiveTab(next[0].id)
      if (activeView === 'compare') setActiveView('overview')
    } else if (activeTab === id) {
      setActiveTab(next[0].id)
    }
  }

  function clearAll() {
    stopSearch()
    searchesRef.current = []
    setSearches([])
    setActiveTab(null)
    setActiveView('overview')
    setError(null)
    setNotice(null)
    setLoading(false)
    setFiltersByTab({})
    setSortByTab({})
    setReady(true)
  }

  useEffect(() => {
    try {
      if (history.length) localStorage.setItem(HISTORY_KEY, JSON.stringify(history))
      else localStorage.removeItem(HISTORY_KEY)
    } catch { /* storage unavailable */ }
  }, [history])

  useEffect(() => {
    saveBookmarks(bookmarks)
  }, [bookmarks])

  const toggleBookmark = useCallback(nctId => {
    setBookmarks(prev => toggleBookmarkId(prev, nctId))
  }, [])

  const clearHistory = () => setHistory([])

  const handleSearch = useCallback((query, field = 'intr') => runSearch({ query: query.trim(), field }), [runSearch])

  const onSort = useCallback((key, reset = false) => {
    if (activeSearchId === null) return
    setSortByTab(prev => {
      const cur = prev[activeSearchId] ?? { sort: null, dir: 'desc' }
      if (!key) return { ...prev, [activeSearchId]: { sort: null, dir: 'desc' } }
      if (!reset && cur.sort === key) {
        return { ...prev, [activeSearchId]: { sort: key, dir: cur.dir === 'asc' ? 'desc' : 'asc' } }
      }
      return { ...prev, [activeSearchId]: { sort: key, dir: NUMERIC_SORTS.includes(key) ? 'desc' : 'asc' } }
    })
  }, [activeSearchId])

  const filtered = useMemo(
    () => (activeResult ? applyFilters(activeResult.records, filters) : []),
    [activeResult, filters],
  )
  const sorted = useMemo(() => sortRows(filtered, sort, dir), [filtered, sort, dir])

  const latestRetrievedAt = useMemo(() => {
    if (activeResult?.retrievedAt && !showCompare) return activeResult.retrievedAt
    const stamps = searches.map(s => s.retrievedAt).filter(Boolean).sort()
    return stamps.at(-1) ?? null
  }, [activeResult, searches, showCompare])

  return {
    searches,
    activeTab,
    activeView,
    activeResult,
    showCompare,
    ready,
    hasResults: searches.length > 0,
    atMax: searches.length >= MAX_SEARCHES,
    loading,
    pending,
    progress,
    error,
    dismissError: () => setError(null),
    notice,
    history,
    filters,
    setFilters,
    filtered,
    sorted,
    sort,
    dir,
    bookmarks,
    toggleBookmark,
    latestRetrievedAt,
    runSearch,
    handleSearch,
    cancelLoading,
    selectTab,
    selectView,
    removeSearch,
    clearAll,
    clearHistory,
    onSort,
  }
}
