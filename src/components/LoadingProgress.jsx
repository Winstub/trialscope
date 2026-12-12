import { Loader2, X } from 'lucide-react'
import { fmt } from '../utils/format.js'

function Sk({ className = '' }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />
}

/** Skeleton mirroring the Dashboard grid so layout does not jump when data loads. */
export function DashboardSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="card p-4 space-y-2.5">
            <Sk className="h-3.5 w-20" />
            <Sk className="h-7 w-16" />
            <Sk className="h-3 w-28 max-w-full" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="card p-5 space-y-3">
            <Sk className="h-4 w-36" />
            <Sk className="h-3 w-48" />
            <Sk className="h-48 w-full" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 card p-5 space-y-3">
          <Sk className="h-4 w-44" />
          <Sk className="h-56 w-full" />
        </div>
        <div className="card p-5 space-y-3">
          <Sk className="h-4 w-32" />
          <Sk className="h-56 w-full" />
        </div>
      </div>
      <div className="card p-5 space-y-3">
        <Sk className="h-4 w-48" />
        <Sk className="h-44 w-full" />
      </div>
    </div>
  )
}

export default function LoadingProgress({ loaded, total, query, page, retry, onCancel, phase }) {
  const pct = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0
  return (
    <div className="card p-4 sm:p-5 no-print">
      <div className="flex items-center gap-3">
        <Loader2 className="w-5 h-5 text-brand-700 animate-spin flex-shrink-0" aria-hidden="true" />
        <div className="flex-1 min-w-0" role="status">
          <p className="text-sm font-semibold text-slate-900 truncate">
            Fetching trials for <span className="text-brand-700">“{query}”</span>
          </p>
          <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
            {retry
              ? `Retrying ClinicalTrials.gov (attempt ${retry.attempt}) in ${Math.ceil(retry.waitMs / 1000)}s…`
              : total > 0
                ? phase
                  ? `${fmt(loaded)} unique studies loaded · ${phase}`
                  : `${fmt(loaded)} of ${fmt(total)} studies loaded${page ? ` · page ${page}` : ''} (${pct}%)`
                : phase ?? 'Contacting ClinicalTrials.gov…'}
          </p>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="btn-secondary text-xs flex items-center gap-1 py-1.5 px-3 flex-shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" /> Cancel
          </button>
        )}
      </div>
      <div
        className="mt-3 h-1.5 bg-slate-100 rounded-full overflow-hidden"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={total > 0 ? pct : undefined}
        aria-label="Loading progress"
      >
        <div
          className={`h-full bg-brand-700 rounded-full transition-[width] duration-300 ${total === 0 ? 'w-1/4 progress-pulse' : ''}`}
          style={total > 0 ? { width: `${pct}%` } : undefined}
        />
      </div>
    </div>
  )
}
