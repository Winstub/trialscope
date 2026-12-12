import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fetchAllStudies, aggregateStudies, FetchAbortedError, SEARCH_FIELDS } from '../utils/api.js'
import {
  EMPTY_FILTERS,
  NUMERIC_SORTS,
  applyFilters,
  buildUrlSearch,
  readUrlState,
  searchKey,
  sortRows,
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
      ? raw.filter(h => h && typeof h.query === 'string' && h.query.trim() && Object.hasOwn(SEARCH_FIELDS, h.field)).slice(0, MAX_HISTORY)
      : []
  } catch {
    return []
  }
}

/**
 * Manages live searches, in-memory fetch caching, cancellation, search history,
 * active tab, filters, sorting, and shared URLs.
 */
export default function useTrialSearches() {
  const [boot] = useState(() => readUrlState())
  const [searches, setSearches]   = useState([])
  const [activeTab, setActiveTab] = useState(null)
  const [loading, setLoading]     = useState(() => boot.searches.length > 0)
  const [pending, setPending]     = useState(() => boot.searches[0] ?? null)
  const [progress, setProgress]   = useState(INITIAL_PROGRESS)
  const [error, setError]         = useState(null)
  const [notice, setNotice]       = useState(null)
  const [history, setHistory]     = useState(loadHistory)
  const [filters, setFilters]     = useState(() => boot.filters)
  const [sort, setSort]           = useState(() => boot.sort)
  const [dir, setDir]             = useState(() => boot.dir)
  const [ready, setReady]         = useState(() => boot.searches.length === 0)

  const searchesRef = useRef([])
  const abortRef    = useRef(null)
  const tokenRef    = useRef(0)
  const idRef       = useRef(1)
  const cacheRef    = useRef(new Map())
  const restoreRef = useRef(0)

  const runSearch = useCallback(async (search, { boot: isBoot = false, refresh = false } = {}) => {
    if (!search.query.trim()) return null
    const key = searchKey(search)
    const existing = searchesRef.current.find(s => s.key === key)
    if (existing && !refresh) {
      if (!isBoot) {
        tokenRef.current++
        abortRef.current?.abort()
        setLoading(false)
        setActiveTab(existing.id)
        setFilters(EMPTY_FILTERS)
        setSort(null)
        setError(null)
        setNotice(null)
      }
      return existing
    }
    if (!existing && searchesRef.current.length >= MAX_SEARCHES) return null

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    const token = ++tokenRef.current

    setPending(search)
    setLoading(true)
    if (!isBoot) {
      setError(null)
      setNotice(null)
    }
    setProgress(INITIAL_PROGRESS)

    try {
      let data = refresh ? null : cacheRef.current.get(key)
      if (!data) {
        data = await fetchAllStudies(search.query, {
          field: search.field,
          signal: controller.signal,
          onProgress: p => {
            if (token === tokenRef.current) {
              setProgress({ loaded: p.loaded, total: p.total, page: p.page, retry: p.retry ?? null, phase: p.phase ?? null })
            }
          },
        })
      }
      if (token !== tokenRef.current) return null

      if (!data.incomplete && data.records.length) cacheRef.current.set(key, data)

      if (data.records.length === 0) {
        setNotice(search)
        return null
      }

      const id = existing?.id ?? idRef.current++
      const entry = {
        id,
        key,
        query: search.query,
        field: search.field,
        records: data.records,
        stats: aggregateStudies(data.records),
        totalCount: data.totalCount,
        truncated: data.truncated,
        incomplete: data.incomplete,
        profile: data.profile ?? null,
        siteQuery: data.profile ? siteTerm(data.profile) : null,
        color: SEARCH_COLORS[(id - 1) % SEARCH_COLORS.length],
      }
      if (existing && !searchesRef.current.some(s => s.id === id)) return null
      const next = existing
        ? searchesRef.current.map(s => s.id === id ? entry : s)
        : [...searchesRef.current, entry]
      searchesRef.current = next
      setSearches(next)
      if (!isBoot && !existing) {
        setActiveTab(next.length >= 2 ? 'compare' : id)
        setFilters(EMPTY_FILTERS)
        setSort(null)
      }
      setHistory(prev => [
        { query: search.query, field: search.field },
        ...prev.filter(h => searchKey(h) !== key),
      ].slice(0, MAX_HISTORY))
      return entry
    } catch (err) {
      if (err instanceof FetchAbortedError || token !== tokenRef.current) return null
      setError({ message: err.message ?? 'An unexpected error occurred.', search, refresh })
      return null
    } finally {
      if (token === tokenRef.current) setLoading(false)
    }
  }, [])

  const stopSearch = useCallback(() => {
    restoreRef.current++
    tokenRef.current++
    abortRef.current?.abort()
  }, [])

  useEffect(() => {
    if (!boot.searches.length) return
    const restore = ++restoreRef.current

    async function restoreSearches() {
      const entries = []
      for (const search of boot.searches) {
        if (restore !== restoreRef.current) return
        entries.push(await runSearch(search, { boot: true }))
      }
      if (restore !== restoreRef.current) return

      const list = searchesRef.current
      setActiveTab(list.length >= 2 && (boot.tab === 'compare' || boot.tab === null)
        ? 'compare'
        : (entries[Number(boot.tab)] ?? list.at(-1))?.id ?? null)
      setReady(true)
    }

    // Let Strict Mode discard the first effect before starting a request.
    queueMicrotask(restoreSearches)
    return stopSearch
  }, [boot, runSearch, stopSearch])

  // Keep the address bar and document title in sync so any view is shareable.
  useEffect(() => {
    if (!ready) return
    const tab = activeTab === 'compare' ? 'compare' : searches.findIndex(s => s.id === activeTab)
    const qs = buildUrlSearch({ searches, tab: tab === -1 ? null : tab, filters, sort, dir })
    if (qs !== window.location.search) {
      window.history.replaceState(null, '', `${window.location.pathname}${qs}${window.location.hash}`)
    }
    document.title = searches.length
      ? `${searches.map(s => s.query).join(' vs ')} — TrialScope`
      : 'TrialScope — ClinicalTrials.gov Analytics'
  }, [ready, searches, activeTab, filters, sort, dir])

  function cancelLoading() {
    stopSearch()
    if (!ready) {
      const list = searchesRef.current
      setActiveTab(list.length >= 2 ? 'compare' : list[0]?.id ?? null)
    }
    setLoading(false)
    setReady(true)
  }

  function selectTab(tab) {
    if (tab === activeTab) return
    setActiveTab(tab)
    setFilters(EMPTY_FILTERS)
    setSort(null)
  }

  function removeSearch(id) {
    const next = searchesRef.current.filter(s => s.id !== id)
    searchesRef.current = next
    setSearches(next)
    if (!next.length) selectTab(null)
    else if (next.length === 1) selectTab(next[0].id)
    else if (activeTab === id) selectTab('compare')
  }

  function clearAll() {
    stopSearch()
    searchesRef.current = []
    setSearches([])
    setActiveTab(null)
    setError(null)
    setNotice(null)
    setLoading(false)
    setFilters(EMPTY_FILTERS)
    setSort(null)
    setReady(true)
  }

  useEffect(() => {
    try {
      if (history.length) localStorage.setItem(HISTORY_KEY, JSON.stringify(history))
      else localStorage.removeItem(HISTORY_KEY)
    } catch { /* storage unavailable */ }
  }, [history])

  const clearHistory = () => setHistory([])

  const handleSearch = useCallback((query, field = 'intr') => runSearch({ query: query.trim(), field }), [runSearch])

  const onSort = useCallback((key, reset = false) => {
    if (!key) { setSort(null); return }
    if (!reset && sort === key) {
      setDir(d => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSort(key)
      setDir(NUMERIC_SORTS.includes(key) ? 'desc' : 'asc')
    }
  }, [sort])

  const activeResult = searches.find(s => s.id === activeTab) ?? null
  const showCompare  = activeTab === 'compare' && searches.length >= 2

  const filtered = useMemo(() => (activeResult ? applyFilters(activeResult.records, filters) : []), [activeResult, filters])
  const sorted   = useMemo(() => sortRows(filtered, sort, dir), [filtered, sort, dir])

  return {
    searches,
    activeTab,
    activeResult,
    showCompare,
    ready,
    hasResults: ready && searches.length > 0,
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
    runSearch,
    handleSearch,
    cancelLoading,
    selectTab,
    removeSearch,
    clearAll,
    clearHistory,
    onSort,
  }
}
