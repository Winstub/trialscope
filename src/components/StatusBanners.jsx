import { AlertCircle, Info, RefreshCw, Search, SearchX, X } from 'lucide-react'
import { EXAMPLE_SEARCHES } from '../utils/constants.js'
import { ExampleChip } from './EmptyLanding.jsx'
import { fmt } from '../utils/format.js'

export function ErrorBanner({ error, onRetry, onDismiss }) {
  return (
    <div className="card no-print p-4 sm:p-5 border-red-200 bg-red-50/90 flex flex-col sm:flex-row sm:items-start gap-3">
      <div className="flex items-start gap-3 flex-1 min-w-0">
        <AlertCircle className="w-5 h-5 text-red-700 flex-shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0 [overflow-wrap:anywhere]" role="alert">
          <p className="font-semibold text-sm text-red-900">
            Search failed{error.search ? ` for “${error.search.query}”` : ''}
          </p>
          <p className="text-sm text-red-800 mt-0.5 leading-relaxed">{error.message}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {error.search && (
          <button type="button" onClick={() => onRetry(error.search, { refresh: error.refresh })} className="btn-secondary text-xs sm:text-sm flex items-center gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" /> Retry
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss error"
            className="p-2 rounded-lg text-red-700 hover:bg-red-100 transition-colors"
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
    <div className="card no-print p-6 sm:p-8 text-center" role="status">
      <div className="mx-auto w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center">
        <SearchX className="w-5 h-5 text-slate-600" aria-hidden="true" />
      </div>
      <p className="mt-3 text-base font-semibold text-slate-900 [overflow-wrap:anywhere]">
        No trials found for “{notice.query}”
      </p>
      <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto leading-relaxed">
        Check the spelling, try a broader term, or switch the search scope between Intervention, Condition, Any term, and Target.
      </p>
      {notice.field !== 'term' && (
        <div className="mt-4">
          <button
            type="button"
            onClick={() => onRunSearch({ query: notice.query, field: 'term' })}
            className="btn-secondary text-sm inline-flex items-center gap-1.5 max-w-full"
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            Try in Any term
          </button>
        </div>
      )}
      <div className="mt-5 pt-5 border-t border-slate-100">
        <p className="section-kicker mb-2.5">Or try an example</p>
        <div className="flex flex-wrap justify-center gap-2">
          {EXAMPLE_SEARCHES.slice(0, 4).map(ex => (
            <ExampleChip key={`${ex.field}:${ex.query}`} example={ex} onClick={onRunSearch} />
          ))}
        </div>
      </div>
    </div>
  )
}

export function PartialResultsBanner({ entry, onRetry, loading, showQuery }) {
  return (
    <div className="flex items-start gap-2.5 text-sm text-amber-950 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3" role="note">
      <Info className="w-4 h-4 text-amber-700 flex-shrink-0 mt-0.5" aria-hidden="true" />
      <span className="leading-relaxed min-w-0 [overflow-wrap:anywhere]">
        {showQuery && <strong className="mr-1">{entry.query}</strong>}
        {entry.incomplete
          ? `Partial results: loading stopped early (${entry.incomplete}) — showing ${fmt(entry.records.length)} of ${fmt(entry.totalCount)} trials.`
          : `Result set capped at ${fmt(entry.records.length)} of ${fmt(entry.totalCount)} trials. Try a more specific search for full accuracy.`}
      </span>
      {entry.incomplete && (
        <button type="button" onClick={onRetry} disabled={loading} className="no-print ml-auto font-semibold underline underline-offset-2 disabled:opacity-50">
          Retry
        </button>
      )}
    </div>
  )
}
