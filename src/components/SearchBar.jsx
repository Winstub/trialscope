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

  useEffect(() => {
    function onKey(e) {
      if (
        e.key === '/' &&
        !e.altKey &&
        !e.ctrlKey &&
        !e.metaKey &&
        !inputRef.current?.disabled &&
        !e.target.closest?.('input, textarea, select, [contenteditable]')
      ) {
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
      onSubmit={e => {
        e.preventDefault()
        submit()
      }}
    >
      <div className="flex gap-2.5">
        <div className="relative flex-1 min-w-0 flex h-[41px] rounded-[10px] border border-[#2b394c] hover:border-[#3d526e] bg-[#111d2def] focus-within:border-[#4be1d2] focus-within:shadow-[0_0_0_2px_rgba(75,225,210,0.2)] transition-all">
          <label htmlFor={`${inputId}-field`} className="sr-only">Search scope</label>
          <select
            id={`${inputId}-field`}
            value={field}
            onChange={e => setField(e.target.value)}
            disabled={disabled}
            className="h-full rounded-l-[9px] bg-[#162437] hover:bg-[#1b2c43] border-r border-[#2b394c] text-xs font-semibold text-[#f3f7fc] pl-3 pr-2 max-w-[116px] sm:max-w-none focus:outline-none cursor-pointer transition-colors disabled:opacity-50"
          >
            {Object.entries(SEARCH_FIELDS).map(([k, v]) => (
              <option key={k} value={k} className="bg-[#101a29] text-[#f3f7fc]">
                {v.label}
              </option>
            ))}
          </select>
          <div className="relative flex-1 min-w-0">
            <label htmlFor={inputId} className="sr-only">Search ClinicalTrials.gov</label>
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#93a4bb] pointer-events-none"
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
              onChange={e => {
                setValue(e.target.value)
                setHi(-1)
                setOpen(true)
              }}
              onKeyDown={onKeyDown}
              onFocus={() => setOpen(true)}
              disabled={disabled}
              placeholder={placeholder ?? SEARCH_FIELDS[field].placeholder}
              className="w-full h-full min-w-0 pl-9 pr-9 rounded-r-[9px] bg-transparent text-sm text-[#f3f7fc] placeholder:text-[#93a4bb] focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
            />
            {value && !disabled && (
              <button
                type="button"
                aria-label="Clear search text"
                onClick={() => {
                  setValue('')
                  setHi(-1)
                  inputRef.current?.focus()
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#93a4bb] hover:text-[#f3f7fc] hover:bg-[#1e2e44] transition-colors"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
        <button
          type="submit"
          disabled={!value.trim() || disabled}
          className="btn-primary whitespace-nowrap flex-shrink-0"
        >
          {loading ? (
            <span
              className="w-4 h-4 border-2 border-[#052824]/30 border-t-[#052824] rounded-full animate-spin"
              aria-hidden="true"
            />
          ) : (
            <Search className="w-4 h-4" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">{loading ? 'Loading…' : 'Analyze'}</span>
          <span className="sr-only sm:hidden">Search</span>
        </button>
      </div>

      <p className="mt-1.5 text-[11px] text-[#93a4bb] hidden sm:block">
        Press <kbd className="px-1.5 py-0.5 rounded bg-[#152234] border border-[#2b394c] font-sans text-[#adbbce]">/</kbd> to focus
        {' · '}
        <kbd className="px-1 py-0.5 rounded bg-[#152234] border border-[#2b394c] font-sans text-[#adbbce]">↑</kbd>{' '}
        <kbd className="px-1 py-0.5 rounded bg-[#152234] border border-[#2b394c] font-sans text-[#adbbce]">↓</kbd> recent searches
      </p>

      {showList && (
        <div className="absolute top-full mt-2 left-0 right-0 bg-[#101a29] rounded-[12px] border border-[#2b394c] shadow-card-hover z-50 overflow-hidden">
          <div className="px-3.5 py-2 text-xs font-semibold text-[#93a4bb] border-b border-[#1d2a3a] flex items-center justify-between bg-[#0e1826]">
            <span>Recent searches</span>
            {onClearHistory && (
              <button
                type="button"
                onClick={() => {
                  inputRef.current?.focus()
                  setHi(-1)
                  onClearHistory()
                }}
                className="flex items-center gap-1 font-medium text-[#93a4bb] hover:text-[#ff9c92] transition-colors"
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
                className={`flex items-center gap-2.5 px-3.5 py-2.5 text-sm cursor-pointer transition-colors ${
                  i === hi
                    ? 'bg-[#182638] text-[#4be1d2]'
                    : 'text-[#f3f7fc] hover:bg-[#152234]'
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-[#93a4bb] flex-shrink-0" aria-hidden="true" />
                <span className="truncate">{h.query}</span>
                {h.field !== 'intr' && (
                  <span className="ml-auto pill-badge pill-neutral text-[10px] uppercase tracking-wide flex-shrink-0">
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
