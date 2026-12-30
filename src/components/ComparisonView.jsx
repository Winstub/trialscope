import { useState } from 'react'
import { GitCompareArrows, Plus } from 'lucide-react'
import { PartialResultsBanner } from './StatusBanners.jsx'
import ComparisonSummary from './ComparisonSummary.jsx'
import ComparisonDimensionChart from './ComparisonDimensionChart.jsx'
import ComparisonTimeline from './ComparisonTimeline.jsx'
import SponsorPhaseChart from './SponsorPhaseChart.jsx'
import { DIMENSION_CONFIG, DIMENSION_ORDER, GROUP_FILTERS } from '../utils/constants.js'

const PAIR_PRESETS = [
  { label: 'Pembrolizumab vs Nivolumab', queries: [{ query: 'pembrolizumab', field: 'intr' }, { query: 'nivolumab', field: 'intr' }] },
  { label: 'PD-1 vs VEGF (Targets)', queries: [{ query: 'PD-1', field: 'target' }, { query: 'VEGF', field: 'target' }] },
  { label: 'CAR-T vs NK cell', queries: [{ query: 'CAR-T', field: 'intr' }, { query: 'NK cell', field: 'intr' }] },
]

export default function ComparisonView({ searches, onRetry, onRunSearch, loading }) {
  const [groupFilter, setGroupFilter] = useState('all')
  const [normalize, setNormalize] = useState(false)

  // Helpful state when fewer than 2 searches are loaded yet
  if (searches.length < 2) {
    return (
      <section className="card card-pad text-center max-w-2xl mx-auto my-6">
        <div className="mx-auto w-12 h-12 rounded-[13px] bg-[#4be1d2]/12 border border-[#4be1d2]/35 flex items-center justify-center text-[#4be1d2]">
          <GitCompareArrows className="w-6 h-6" aria-hidden="true" />
        </div>
        <h2 className="section-h2 mt-4">Add a second search to compare side-by-side</h2>
        <p className="text-sm text-[#adbbce] mt-2 leading-relaxed">
          {searches.length === 1
            ? `You currently have “${searches[0].query}” loaded. Run another search above to unlock overlaid timelines, KPI comparisons, Sponsor-by-Phase landscapes, and dimension breakdowns.`
            : 'Run two or more searches above—or pick a quick comparison pair below—to benchmark clinical pipelines side-by-side.'}
        </p>

        {searches.length === 1 && (
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {['nivolumab', 'atezolizumab', 'bevacizumab', 'CAR-T']
              .filter(q => q.toLowerCase() !== searches[0].query.toLowerCase())
              .slice(0, 3)
              .map(q => (
                <button
                  key={q}
                  type="button"
                  disabled={loading}
                  onClick={() => onRunSearch?.({ query: q, field: 'intr' })}
                  className="btn-secondary btn-compact"
                >
                  <Plus className="w-3.5 h-3.5 text-[#4be1d2]" aria-hidden="true" />
                  Compare with {q}
                </button>
              ))}
          </div>
        )}

        {searches.length === 0 && (
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {PAIR_PRESETS.map(p => (
              <button
                key={p.label}
                type="button"
                disabled={loading}
                onClick={async () => {
                  for (const q of p.queries) {
                    await onRunSearch?.(q)
                  }
                }}
                className="btn-secondary btn-compact"
              >
                <GitCompareArrows className="w-3.5 h-3.5 text-[#4be1d2]" aria-hidden="true" />
                {p.label}
              </button>
            ))}
          </div>
        )}
      </section>
    )
  }

  const activeGroupLabel = GROUP_FILTERS.find(f => f.key === groupFilter)?.label ?? 'All Studies'

  return (
    <div className="space-y-5">
      {searches
        .filter(s => s.truncated || s.incomplete)
        .map(s => (
          <PartialResultsBanner
            key={s.id}
            entry={s}
            showQuery
            onRetry={() => onRetry(s, { refresh: true })}
            loading={loading}
          />
        ))}

      {/* Comparison controls bar */}
      <div className="card-solid flex items-center gap-3 flex-wrap px-4 py-3 no-print">
        <div
          className="flex flex-wrap bg-[#0a1320] border border-[#1d2a3a] rounded-[10px] p-1 gap-1"
          role="group"
          aria-label="Filter comparison by recruitment status"
        >
          {GROUP_FILTERS.map(f => {
            const active = groupFilter === f.key
            return (
              <button
                key={f.key}
                type="button"
                aria-pressed={active}
                onClick={() => setGroupFilter(f.key)}
                className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold transition-all ${
                  active
                    ? 'bg-[#1a2c44] text-[#4be1d2] shadow-sm'
                    : 'text-[#93a4bb] hover:text-[#f3f7fc]'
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
          className={`btn-compact rounded-[9px] text-xs font-semibold border transition-all ${
            normalize
              ? 'bg-[#4be1d2]/15 text-[#4be1d2] border-[#4be1d2]/60'
              : 'bg-[#111d2def] text-[#adbbce] border-[#2b394c] hover:text-[#f3f7fc]'
          }`}
        >
          {normalize ? '% Share' : 'Raw Count'}
        </button>

        <span className="text-xs text-[#93a4bb] hidden md:inline ml-auto">
          Showing {normalize ? 'percentage share within each query' : 'raw trial counts'} for “{activeGroupLabel}”
        </span>
      </div>

      {/* KPI Comparison + Side-by-Side Matrix */}
      <ComparisonSummary searches={searches} />

      {/* Overlaid Timeline */}
      <ComparisonTimeline searches={searches} groupFilter={groupFilter} />

      {/* Sponsor-by-Phase Side-by-Side Comparison */}
      <section aria-labelledby="cmp-sponsor-phase-h" className="space-y-3">
        <div className="flex items-baseline gap-2.5 flex-wrap pt-1">
          <h2 id="cmp-sponsor-phase-h" className="section-h2 flex items-center gap-2.5">
            <span
              className="w-1.5 h-5 rounded-full bg-[#aa90ff] inline-block shadow-[0_0_10px_rgba(170,144,255,0.65)]"
              aria-hidden="true"
            />
            Sponsor-by-Phase Landscape Comparison
          </h2>
          <span className="text-xs text-[#93a4bb]">Top sponsors broken down by development phase per search</span>
        </div>
        <div className="chart-grid-2 [&>*]:min-w-0">
          {searches.map(s => (
            <SponsorPhaseChart
              key={s.id}
              records={s.records}
              topLimit={7}
              title={s.query}
              subtitle="Top lead sponsors segmented across clinical phases"
            />
          ))}
        </div>
      </section>

      {/* Dimension Comparison Charts */}
      <section aria-labelledby="cmp-dims-h" className="space-y-3">
        <div className="flex items-baseline gap-2.5 flex-wrap pt-1">
          <h2 id="cmp-dims-h" className="section-h2 flex items-center gap-2.5">
            <span
              className="w-1.5 h-5 rounded-full bg-[#4be1d2] inline-block shadow-[0_0_10px_rgba(75,225,210,0.65)]"
              aria-hidden="true"
            />
            Dimension Benchmarks
          </h2>
        </div>
        <div className="space-y-3">
          {DIMENSION_ORDER.map((dimKey, i) => (
            <ComparisonDimensionChart
              key={dimKey}
              searches={searches}
              config={DIMENSION_CONFIG[dimKey]}
              dimKey={dimKey}
              groupFilter={groupFilter}
              normalize={normalize}
              defaultExpanded={i < 2}
            />
          ))}
        </div>
      </section>
    </div>
  )
}
