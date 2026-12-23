import { Check, Download, Layers, Link2, Printer, X } from 'lucide-react'
import SearchBar from './SearchBar.jsx'
import { SEARCH_FIELDS } from '../utils/api.js'
import { fmt } from '../utils/format.js'
import { MAX_SEARCHES } from '../hooks/useTrialSearches.js'

export default function SearchToolbar({
  searches,
  activeTab,
  loading,
  history,
  atMax,
  restoring,
  hasResults,
  canExport,
  copied,
  onSearch,
  onClearHistory,
  onSelectTab,
  onRemoveSearch,
  onCopyLink,
  onExport,
  onPrint,
  onClearAll,
}) {
  return (
    <div className="bg-white border-b border-slate-200/90 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
        <div className="flex flex-col lg:flex-row lg:items-start gap-3">
          <SearchBar
            onSearch={onSearch}
            loading={loading}
            history={history}
            onClearHistory={onClearHistory}
            disabled={atMax || restoring}
            placeholder={
              restoring ? 'Restoring shared searches…' : atMax
                ? `Max ${MAX_SEARCHES} searches — remove one to add more`
                : hasResults
                  ? 'Add another search to compare…'
                  : undefined
            }
          />
          {hasResults && (
            <div
              className="flex items-center gap-2 lg:ml-auto lg:pt-0.5 flex-wrap sm:flex-nowrap"
              role="group"
              aria-label="Share and export"
            >
              <button
                type="button"
                onClick={onCopyLink}
                className="btn-secondary flex items-center gap-1.5 text-sm max-sm:flex-1 max-sm:justify-center max-sm:px-2.5"
                title="Copy a shareable link to this exact view"
                aria-label={copied ? 'Link copied' : 'Copy shareable link'}
              >
                {copied
                  ? <Check className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  : <Link2 className="w-4 h-4 text-slate-600" aria-hidden="true" />}
                <span className="max-sm:sr-only">{copied ? 'Copied' : 'Share'}</span>
              </button>
              <button
                type="button"
                onClick={onExport}
                disabled={loading || !canExport}
                className="btn-secondary flex items-center gap-1.5 text-sm max-sm:flex-1 max-sm:justify-center max-sm:px-2.5"
                title="Export visible rows as CSV"
                aria-label="Export CSV"
              >
                <Download className="w-4 h-4 text-slate-600" aria-hidden="true" />
                <span className="max-sm:sr-only">CSV</span>
              </button>
              <button
                type="button"
                onClick={onPrint}
                className="btn-secondary flex items-center gap-1.5 text-sm max-sm:flex-1 max-sm:justify-center max-sm:px-2.5"
                title="Print or save as PDF"
                aria-label="Print or save as PDF"
              >
                <Printer className="w-4 h-4 text-slate-600" aria-hidden="true" />
                <span className="max-sm:sr-only">Print / PDF</span>
              </button>
              <button
                type="button"
                onClick={onClearAll}
                className="btn-secondary flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 max-sm:flex-1 max-sm:justify-center max-sm:px-2.5"
                title="Clear all searches"
                aria-label="Clear all searches"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span className="max-sm:sr-only">Clear</span>
              </button>
            </div>
          )}
        </div>

        {hasResults && (
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-1.5 flex-wrap" role="group" aria-label="Active searches">
            {searches.map(s => {
              const on = activeTab === s.id
              return (
                <span
                  key={s.id}
                  className={`inline-flex items-stretch rounded-lg border text-xs font-semibold overflow-hidden transition-colors ${
                    on
                      ? 'bg-slate-900 border-slate-900 text-white shadow-sm'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectTab(s.id)}
                    aria-pressed={on}
                    className="flex items-center gap-1.5 pl-2.5 pr-1.5 py-1.5 rounded-none focus-visible:ring-inset focus-visible:ring-offset-0"
                  >
                    <span
                      className="w-2 h-2 rounded-full flex-shrink-0"
                      style={{ backgroundColor: on ? 'rgba(255,255,255,0.85)' : s.color }}
                      aria-hidden="true"
                    />
                    <span className="max-w-[135px] sm:max-w-[200px] truncate">{s.query}</span>
                    {s.field !== 'intr' && (
                      <span className={`text-[10px] font-medium ${on ? 'text-white/85' : 'text-slate-500'}`}>
                        {SEARCH_FIELDS[s.field].label.toLowerCase()}
                      </span>
                    )}
                    <span className={`font-medium tabular-nums ${on ? 'text-white/90' : 'text-slate-500'}`}>
                      {fmt(s.records.length)}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveSearch(s.id)}
                    aria-label={`Remove search ${s.query}`}
                    className={`px-1.5 rounded-none transition-colors focus-visible:ring-inset focus-visible:ring-offset-0 ${
                      on ? 'hover:bg-black/15 text-white/85 hover:text-white' : 'hover:bg-slate-100 text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <X className="w-3 h-3" aria-hidden="true" />
                  </button>
                </span>
              )
            })}
            {searches.length >= 2 && (
              <button
                type="button"
                onClick={() => onSelectTab('compare')}
                aria-pressed={activeTab === 'compare'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  activeTab === 'compare'
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-300 hover:border-slate-500'
                }`}
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                Compare all {searches.length}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
