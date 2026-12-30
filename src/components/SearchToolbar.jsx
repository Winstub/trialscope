import { Check, Download, Layers, Link2, Printer, X, Sparkles } from 'lucide-react'
import SearchBar from './SearchBar.jsx'
import { SEARCH_FIELDS } from '../utils/api.js'
import { fmt } from '../utils/format.js'
import { MAX_SEARCHES } from '../hooks/useTrialSearches.js'

export default function SearchToolbar({
  searches,
  activeTab,
  activeResult,
  showCompare,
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
    <section className="hero-surface no-print">
      {/* Subtle pure-CSS/SVG scientific grid + radial aura */}
      <div className="hero-grid-bg pointer-events-none absolute inset-0" aria-hidden="true" />
      <svg
        className="pointer-events-none absolute right-0 top-0 h-full w-[480px] opacity-20"
        viewBox="0 0 480 220"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="380" cy="40" r="140" stroke="#4be1d2" strokeOpacity="0.22" strokeDasharray="4 6" />
        <circle cx="380" cy="40" r="88" stroke="#66acff" strokeOpacity="0.24" />
        <path d="M220 190 Q310 110 470 130" stroke="#4be1d2" strokeOpacity="0.25" strokeWidth="1.2" />
      </svg>

      <div className="relative max-w-[1490px] mx-auto px-4 sm:px-6 py-6 sm:py-7">
        {/* Hero heading row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-5">
          <div className="min-w-0">
            {showCompare && searches.length >= 2 ? (
              <>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#4be1d2] mb-1">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  Multi-Query Comparison
                </span>
                <h1 className="display-h1 truncate">
                  {searches.map(s => s.query).join(' vs ')}
                </h1>
              </>
            ) : activeResult ? (
              <>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="pill-badge pill-cyan text-[10px] uppercase tracking-wider">
                    {SEARCH_FIELDS[activeResult.field].label}
                  </span>
                  <span className="text-xs text-[#93a4bb] tabular-nums">
                    {fmt(activeResult.records.length)} trials loaded
                    {activeResult.totalCount > activeResult.records.length &&
                      ` of ${fmt(activeResult.totalCount)} on ClinicalTrials.gov`}
                    {activeResult.streaming ? ' · streaming remaining pages…' : ''}
                  </span>
                </div>
                <h1 className="display-h1 flex items-center gap-3 flex-wrap">
                  <span
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{
                      backgroundColor: activeResult.color,
                      boxShadow: `0 0 12px ${activeResult.color}`,
                    }}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 [overflow-wrap:anywhere]">{activeResult.query}</span>
                </h1>
              </>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#4be1d2] mb-1">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  Executive Clinical Trial Analytics
                </span>
                <h1 className="display-h1">ClinicalTrials.gov Intelligence Workspace</h1>
              </>
            )}
          </div>

          {hasResults && (
            <div
              className="flex items-center gap-2 flex-wrap sm:flex-nowrap flex-shrink-0"
              role="group"
              aria-label="Share and export"
            >
              <button
                type="button"
                onClick={onCopyLink}
                className="btn-secondary max-sm:flex-1"
                title="Copy a shareable link to this exact view"
                aria-label={copied ? 'Link copied' : 'Copy shareable link'}
              >
                {copied ? (
                  <Check className="w-4 h-4 text-[#51dbad]" aria-hidden="true" />
                ) : (
                  <Link2 className="w-4 h-4 text-[#93a4bb]" aria-hidden="true" />
                )}
                <span className="max-sm:sr-only">{copied ? 'Copied' : 'Share'}</span>
              </button>
              <button
                type="button"
                onClick={onExport}
                disabled={!canExport}
                className="btn-secondary max-sm:flex-1"
                title="Export visible rows as CSV"
                aria-label="Export CSV"
              >
                <Download className="w-4 h-4 text-[#93a4bb]" aria-hidden="true" />
                <span className="max-sm:sr-only">CSV</span>
              </button>
              <button
                type="button"
                onClick={onPrint}
                className="btn-secondary max-sm:flex-1"
                title="Print or save as PDF"
                aria-label="Print or save as PDF"
              >
                <Printer className="w-4 h-4 text-[#93a4bb]" aria-hidden="true" />
                <span className="max-sm:sr-only">Print</span>
              </button>
              <button
                type="button"
                onClick={onClearAll}
                className="btn-secondary hover:text-[#ff9c92] hover:border-[#ff9c92]/40 max-sm:flex-1"
                title="Clear all searches"
                aria-label="Clear all searches"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span className="max-sm:sr-only">Clear</span>
              </button>
            </div>
          )}
        </div>

        {/* Search input row */}
        <div className="flex flex-col lg:flex-row lg:items-start gap-3">
          <SearchBar
            onSearch={onSearch}
            loading={loading}
            history={history}
            onClearHistory={onClearHistory}
            disabled={atMax || restoring}
            placeholder={
              restoring
                ? 'Restoring shared searches…'
                : atMax
                  ? `Max ${MAX_SEARCHES} searches — remove one to add more`
                  : hasResults
                    ? 'Add another intervention, condition, or target to compare…'
                    : undefined
            }
          />
        </div>

        {/* Active search tabs */}
        {hasResults && (
          <div
            className="mt-4 pt-3.5 border-t border-[#1d2a3a] flex items-center gap-2 flex-wrap"
            role="group"
            aria-label="Active searches"
          >
            <span className="section-kicker mr-1">Queries</span>
            {searches.map(s => {
              const on = !showCompare && activeTab === s.id
              return (
                <span
                  key={s.id}
                  className={`inline-flex items-stretch rounded-[10px] border text-xs font-semibold overflow-hidden transition-all ${
                    on
                      ? 'bg-[#17283d] border-[#4be1d2]/60 text-[#f3f7fc] shadow-[0_0_14px_rgba(75,225,210,0.16)]'
                      : 'bg-[#111d2def] text-[#adbbce] border-[#2b394c] hover:border-[#3d526e] hover:text-[#f3f7fc]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectTab(s.id)}
                    aria-pressed={on}
                    className="flex items-center gap-2 pl-3 pr-2 py-1.5 rounded-none"
                  >
                    <span
                      className="w-2 h-2 rounded-full flex-shrink-0"
                      style={{ backgroundColor: s.color }}
                      aria-hidden="true"
                    />
                    <span className="max-w-[140px] sm:max-w-[210px] truncate">{s.query}</span>
                    {s.field !== 'intr' && (
                      <span className="text-[10px] font-medium text-[#93a4bb]">
                        {SEARCH_FIELDS[s.field].label.toLowerCase()}
                      </span>
                    )}
                    <span className="font-medium tabular-nums text-[#4be1d2]">
                      {fmt(s.records.length)}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveSearch(s.id)}
                    aria-label={`Remove search ${s.query}`}
                    className="px-2 rounded-none text-[#93a4bb] hover:text-[#ff9c92] hover:bg-[#1f3148] transition-colors"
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
                aria-pressed={showCompare}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-xs font-semibold border transition-all ${
                  showCompare
                    ? 'bg-[#4be1d2]/15 text-[#4be1d2] border-[#4be1d2]/60 shadow-[0_0_14px_rgba(75,225,210,0.18)]'
                    : 'bg-[#111d2def] text-[#adbbce] border-[#2b394c] hover:border-[#4be1d2]/45 hover:text-[#f3f7fc]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                Compare all {searches.length}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
