import { useEffect, useId, useRef, useState } from 'react'
import { Search, X, Clock, Trash2 } from 'lucide-react'
import { SEARCH_FIELDS } from '../utils/api.js'

export default function SearchBar({
  onSearch,
  loading,
  history = [],
  onClearHistory,
  disabled = false,
  placeholder,
}) {
  const [value, setValue] = useState('')
  const [field, setField] = useState('intr')
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(-1)
  const inputRef = useRef(null)
  const listId = useId()
  const inputId = useId()

  const keyword = value.trim().toLowerCase()
  const matches = history.filter(h => h.query.toLowerCase().includes(keyword))
  const showList = !disabled && open && matches.length > 0
  const activeMatch = showList ? matches[hi] : null

  function submit(q = value, f = field) {
    const query = q.trim()
    if (!query || disabled) return
    setValue(query)
    setField(f)
    setOpen(false)
    setHi(-1)
    onSearch(query, f)
  }

  function onKeyDown(e) {
    if (e.nativeEvent.isComposing) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setHi(i => Math.min(i + 1, matches.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHi(i => Math.max(i - 1, -1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (activeMatch) submit(activeMatch.query, activeMatch.field)
      else submit()
    } else if (e.key === 'Escape') {
      setOpen(false)
      setHi(-1)
    }
  }

  // "/" focuses the search box from anywhere outside form fields
  useEffect(() => {
    function onKey(e) {
      if (e.key === '/' && !e.altKey && !e.ctrlKey && !e.metaKey && !inputRef.current?.disabled &&
          !e.target.closest?.('input, textarea, select, [contenteditable]')) {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <form
      role="search"
      className="relative w-full max-w-3xl"
      onBlur={e => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setOpen(false)
          setHi(-1)
        }
      }}
      onSubmit={e => { e.preventDefault(); submit() }}
    >
      <div className="flex gap-2">
        <div className="relative flex-1 min-w-0 flex rounded-xl border border-slate-300 hover:border-slate-400 bg-white shadow-card focus-within:ring-2 focus-within:ring-brand-700 focus-within:border-brand-700 transition-colors">
          <label htmlFor={`${inputId}-field`} className="sr-only">Search scope</label>
          <select
            id={`${inputId}-field`}
            value={field}
            onChange={e => setField(e.target.value)}
            disabled={disabled}
            className="rounded-l-xl bg-slate-50 hover:bg-slate-100/80 border-r border-slate-200 text-xs font-semibold text-slate-700 pl-2.5 sm:pl-3 pr-1.5 sm:pr-2 py-2.5 max-w-[106px] sm:max-w-none focus:outline-none focus-visible:ring-inset focus-visible:ring-offset-0 cursor-pointer transition-colors disabled:opacity-50"
          >
            {Object.entries(SEARCH_FIELDS).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
          <div className="relative flex-1 min-w-0">
            <label htmlFor={inputId} className="sr-only">Search ClinicalTrials.gov</label>
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id={inputId}
              ref={inputRef}
              type="text"
              role="combobox"
              aria-expanded={showList}
              aria-controls={showList ? listId : undefined}
              aria-autocomplete="list"
              aria-activedescendant={activeMatch ? `${listId}-${hi}` : undefined}
              autoComplete="off"
              value={value}
              onChange={e => { setValue(e.target.value); setHi(-1); setOpen(true) }}
              onKeyDown={onKeyDown}
              onFocus={() => setOpen(true)}
              disabled={disabled}
              placeholder={placeholder ?? SEARCH_FIELDS[field].placeholder}
              className="w-full min-w-0 pl-9 pr-9 py-2.5 rounded-r-xl bg-transparent text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none focus-visible:ring-inset focus-visible:ring-offset-0 disabled:opacity-50 disabled:cursor-not-allowed"
            />
            {value && !disabled && (
              <button
                type="button"
                aria-label="Clear search text"
                onClick={() => { setValue(''); setHi(-1); inputRef.current?.focus() }}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
        <button
          type="submit"
          disabled={!value.trim() || disabled}
          className="btn-primary flex items-center justify-center gap-2 whitespace-nowrap flex-shrink-0"
        >
          {loading
            ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" aria-hidden="true" />
            : <Search className="w-4 h-4" aria-hidden="true" />}
          <span className="hidden sm:inline text-sm">{loading ? 'Searching…' : 'Search'}</span>
          <span className="sr-only sm:hidden">Search</span>
        </button>
      </div>

      <p className="mt-1.5 text-[11px] text-slate-500 hidden sm:block">
        Press <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-sans text-slate-700">/</kbd> to focus
        {' · '}
        <kbd className="px-1 py-0.5 rounded bg-slate-100 border border-slate-200 font-sans text-slate-700">↑</kbd>{' '}
        <kbd className="px-1 py-0.5 rounded bg-slate-100 border border-slate-200 font-sans text-slate-700">↓</kbd> for recent searches
      </p>

      {showList && (
        <div
          className="absolute top-full mt-1.5 left-0 right-0 bg-white rounded-xl border border-slate-200 shadow-lg z-50"
        >
          <div className="px-3.5 py-2 text-xs font-semibold text-slate-500 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
            <span>Recent searches</span>
            {onClearHistory && (
              <button
                type="button"
                onClick={() => { inputRef.current?.focus(); setHi(-1); onClearHistory() }}
                className="flex items-center gap-1 font-medium text-slate-600 hover:text-red-700 transition-colors"
              >
                <Trash2 className="w-3 h-3" aria-hidden="true" /> Clear
              </button>
            )}
          </div>
          <ul id={listId} role="listbox" aria-label="Recent searches">
            {matches.map((h, i) => (
              <li
                key={`${h.field}:${h.query}`}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === hi}
                onMouseDown={e => e.preventDefault()}
                onClick={() => submit(h.query, h.field)}
                onMouseEnter={() => setHi(i)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 text-sm cursor-pointer text-slate-800 transition-colors ${
                  i === hi ? 'bg-brand-50 text-brand-900' : 'hover:bg-slate-50'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" aria-hidden="true" />
                <span className="truncate">{h.query}</span>
                {h.field !== 'intr' && (
                  <span className="ml-auto text-[10px] font-semibold uppercase tracking-wide text-slate-500 flex-shrink-0">
                    {SEARCH_FIELDS[h.field].label}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </form>
  )
}
