import { useState } from 'react'
import { PartialResultsBanner } from './StatusBanners.jsx'
import ComparisonSummary from './ComparisonSummary.jsx'
import ComparisonDimensionChart from './ComparisonDimensionChart.jsx'
import ComparisonTimeline from './ComparisonTimeline.jsx'
import { DIMENSION_CONFIG, DIMENSION_ORDER, GROUP_FILTERS } from '../utils/constants.js'

export default function ComparisonView({ searches, onRetry, loading }) {
  const [groupFilter, setGroupFilter] = useState('all')
  const [normalize, setNormalize] = useState(false)

  const activeGroupLabel = GROUP_FILTERS.find(f => f.key === groupFilter)?.label ?? 'All Studies'

  return (
    <div className="space-y-5">
      <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">Compare searches</h2>
      {searches.filter(s => s.truncated || s.incomplete).map(s => (
        <PartialResultsBanner key={s.id} entry={s} showQuery onRetry={() => onRetry(s, { refresh: true })} loading={loading} />
      ))}
      <div className="flex items-center gap-2.5 flex-wrap bg-white border border-slate-200/90 rounded-xl px-3.5 py-2.5 shadow-card">
        <div className="flex flex-wrap bg-slate-100 rounded-lg p-0.5 gap-0.5" role="group" aria-label="Filter comparison by recruitment status">
          {GROUP_FILTERS.map(f => {
            const active = groupFilter === f.key
            return (
              <button
                key={f.key}
                type="button"
                aria-pressed={active}
                onClick={() => setGroupFilter(f.key)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f.label}
              </button>
            )
          })}
        </div>
        <button
          type="button"
          aria-pressed={normalize}
          onClick={() => setNormalize(n => !n)}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
            normalize
              ? 'bg-brand-700 text-white border-brand-700 shadow-sm'
              : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
          }`}
        >
          {normalize ? '% Share' : 'Raw Count'}
        </button>
        <span className="text-xs text-slate-500 hidden md:inline ml-auto">
          Showing {normalize ? 'percentage share within each search' : 'raw counts'} for “{activeGroupLabel}”
        </span>
      </div>

      <ComparisonSummary searches={searches} />

      <div className="space-y-2.5">
        {DIMENSION_ORDER.map((dimKey, i) => (
          <ComparisonDimensionChart
            key={dimKey}
            searches={searches}
            config={DIMENSION_CONFIG[dimKey]}
            dimKey={dimKey}
            groupFilter={groupFilter}
            normalize={normalize}
            defaultExpanded={i < 3}
          />
        ))}
      </div>

      <ComparisonTimeline searches={searches} groupFilter={groupFilter} />
    </div>
  )
}
