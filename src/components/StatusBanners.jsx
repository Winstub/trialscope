import { AlertCircle, Info, RefreshCw, Search, SearchX, X } from 'lucide-react'
import { EXAMPLE_SEARCHES } from '../utils/constants.js'
import { ExampleChip } from './EmptyLanding.jsx'
import { fmt } from '../utils/format.js'

export function ErrorBanner({ error, onRetry, onDismiss }) {
  return (
    <div className="card no-print p-4 sm:p-5 border-[#ff9c92]/40 bg-[#2a151b]/80 flex flex-col sm:flex-row sm:items-start gap-3">
      <div className="flex items-start gap-3 flex-1 min-w-0">
        <AlertCircle className="w-5 h-5 text-[#ff9c92] flex-shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0 [overflow-wrap:anywhere]" role="alert">
          <p className="font-semibold text-sm text-[#f3f7fc]">
            Search failed{error.search ? ` for “${error.search.query}”` : ''}
          </p>
          <p className="text-xs sm:text-sm text-[#ff9c92] mt-0.5 leading-relaxed">{error.message}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {error.search && (
          <button
            type="button"
            onClick={() => onRetry(error.search, { refresh: error.refresh })}
            className="btn-secondary btn-compact"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" /> Retry
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss error"
            className="p-2 rounded-[9px] text-[#ff9c92] hover:bg-[#ff9c92]/15 transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  )
}

export function NoResultsCard({ notice, onRunSearch }) {
  return (
    <div className="card no-print p-6 sm:p-9 text-center" role="status">
      <div className="mx-auto w-12 h-12 rounded-[12px] bg-[#162336] border border-[#223043] flex items-center justify-center">
        <SearchX className="w-5 h-5 text-[#93a4bb]" aria-hidden="true" />
      </div>
      <p className="mt-3.5 text-base font-semibold text-[#f3f7fc] [overflow-wrap:anywhere]">
        No trials found for “{notice.query}”
      </p>
      <p className="text-sm text-[#adbbce] mt-1 max-w-md mx-auto leading-relaxed">
        Check spelling, try a broader term, or switch the search scope between Intervention, Condition, Any term, and
        Target.
      </p>
      {notice.field !== 'term' && (
        <div className="mt-4">
          <button
            type="button"
            onClick={() => onRunSearch({ query: notice.query, field: 'term' })}
            className="btn-primary"
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            Try in Any term
          </button>
        </div>
      )}
      <div className="mt-6 pt-5 border-t border-[#1d2a3a]">
        <p className="section-kicker mb-3">Or try an example</p>
        <div className="flex flex-wrap justify-center gap-2">
          {EXAMPLE_SEARCHES.slice(0, 5).map(ex => (
            <ExampleChip key={`${ex.field}:${ex.query}`} example={ex} onClick={onRunSearch} />
          ))}
        </div>
      </div>
    </div>
  )
}

export function PartialResultsBanner({ entry, onRetry, loading, showQuery }) {
  return (
    <div
      className="flex items-start gap-2.5 text-xs sm:text-sm text-[#ffc17a] bg-[#ffc17a]/10 border border-[#ffc17a]/30 rounded-[12px] px-4 py-3"
      role="note"
    >
      <Info className="w-4 h-4 text-[#ffc17a] flex-shrink-0 mt-0.5" aria-hidden="true" />
      <span className="leading-relaxed min-w-0 [overflow-wrap:anywhere]">
        {showQuery && <strong className="mr-1 text-[#f3f7fc]">{entry.query}</strong>}
        {entry.incomplete
          ? `Partial results: loading stopped early (${entry.incomplete}) — showing ${fmt(entry.records.length)} of ${fmt(entry.totalCount)} trials.`
          : `Result set capped at ${fmt(entry.records.length)} of ${fmt(entry.totalCount)} trials. Try a more specific search for full accuracy.`}
      </span>
      {entry.incomplete && (
        <button
          type="button"
          onClick={onRetry}
          disabled={loading}
          className="no-print ml-auto font-semibold text-[#f3f7fc] underline underline-offset-2 disabled:opacity-50"
        >
          Retry
        </button>
      )}
    </div>
  )
}
