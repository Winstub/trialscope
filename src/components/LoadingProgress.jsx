import { Loader2, X } from 'lucide-react'
import { fmt } from '../utils/format.js'

function Sk({ className = '' }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />
}

/** Skeleton mirroring the 4-column KPI strip and dark obsidian chart layout. */
export function DashboardSkeleton() {
  return (
    <div className="space-y-5" aria-hidden="true">
      <div className="kpi-grid">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="card card-pad space-y-3">
            <Sk className="h-3.5 w-24" />
            <Sk className="h-9 w-28" />
            <Sk className="h-4 w-36 max-w-full" />
            <Sk className="h-11 w-full" />
          </div>
        ))}
      </div>
      <div className="chart-grid-12">
        <div className="col-span-8 card card-pad space-y-3">
          <Sk className="h-4 w-44" />
          <Sk className="h-64 w-full" />
        </div>
        <div className="col-span-4 card card-pad space-y-3">
          <Sk className="h-4 w-36" />
          <Sk className="h-64 w-full" />
        </div>
      </div>
      <div className="card card-pad space-y-3">
        <Sk className="h-4 w-48" />
        <Sk className="h-44 w-full" />
      </div>
    </div>
  )
}

/** Compact non-blocking loading / streaming banner so early-rendered studies stay interactive. */
export default function LoadingProgress({ loaded, total, query, page, retry, onCancel, phase, compact = false }) {
  const pct = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0
  return (
    <div className={`card no-print ${compact ? 'px-4 py-3' : 'p-4 sm:p-5'}`}>
      <div className="flex items-center gap-3">
        <Loader2 className="w-4 h-4 text-[#4be1d2] animate-spin flex-shrink-0" aria-hidden="true" />
        <div className="flex-1 min-w-0" role="status">
          <div className="flex items-baseline gap-2 flex-wrap">
            <p className="text-xs sm:text-sm font-semibold text-[#f3f7fc] truncate">
              {compact ? 'Streaming remaining pages for ' : 'Fetching trials for '}
              <span className="text-[#4be1d2]">“{query}”</span>
            </p>
            <p className="text-xs text-[#adbbce] tabular-nums">
              {retry
                ? `Retrying (attempt ${retry.attempt}) in ${Math.ceil(retry.waitMs / 1000)}s…`
                : total > 0
                  ? phase
                    ? `${fmt(loaded)} unique studies · ${phase}`
                    : `${fmt(loaded)} of ${fmt(total)} studies${page ? ` · page ${page}` : ''} (${pct}%)`
                  : phase ?? 'Contacting ClinicalTrials.gov…'}
            </p>
          </div>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="btn-secondary btn-compact flex-shrink-0"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" /> Cancel
          </button>
        )}
      </div>
      <div
        className="mt-2.5 h-1.5 bg-[#162336] rounded-full overflow-hidden"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={total > 0 ? pct : undefined}
        aria-label="Loading progress"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${total === 0 ? 'w-1/4 progress-pulse' : ''}`}
          style={{
            ...(total > 0 ? { width: `${pct}%` } : {}),
            background: 'linear-gradient(90deg, #42e2cd, #66acff)',
            boxShadow: '0 0 12px rgba(75, 225, 210, 0.5)',
          }}
        />
      </div>
    </div>
  )
}
