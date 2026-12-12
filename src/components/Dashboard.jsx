import { useMemo } from 'react'
import { X } from 'lucide-react'
import KpiStrip from './KpiStrip.jsx'
import FacetList from './FacetList.jsx'
import StatusDonutChart from './StatusDonutChart.jsx'
import TimelineChart from './TimelineChart.jsx'
import PhaseStatusMatrix from './PhaseStatusMatrix.jsx'
import TrialTable from './TrialTable.jsx'
import TargetPanel from './TargetPanel.jsx'
import GroupedDimensionChart from './GroupedDimensionChart.jsx'
import { aggregateStudies } from '../utils/api.js'
import {
  ENROLLMENT_BINS,
  EMPTY_FILTERS,
  enrollmentBin,
  facet,
  hasFilters,
  isEnrollmentOutlier,
  toggleIn,
  topN,
} from '../utils/filters.js'
import {
  DIMENSION_CONFIG,
  EXPLORER_DIMENSIONS,
  PHASE_CONFIG,
  PHASE_ORDER,
  STATUS_CONFIG,
} from '../utils/constants.js'
import { FACET_COLORS } from '../utils/tokens.js'

function buildFilterChips(filters, set) {
  const sponsorLabels = DIMENSION_CONFIG.sponsorClass.labels
  const chips = []
  filters.status.forEach(v =>
    chips.push({ k: `s:${v}`, label: STATUS_CONFIG[v]?.label ?? v, remove: () => set({ status: filters.status.filter(x => x !== v) }) }),
  )
  filters.phase.forEach(v =>
    chips.push({ k: `p:${v}`, label: PHASE_CONFIG[v]?.label ?? v, remove: () => set({ phase: filters.phase.filter(x => x !== v) }) }),
  )
  filters.cls.forEach(v =>
    chips.push({ k: `c:${v}`, label: sponsorLabels[v] ?? v, remove: () => set({ cls: filters.cls.filter(x => x !== v) }) }),
  )
  filters.country.forEach(v =>
    chips.push({ k: `n:${v}`, label: v, remove: () => set({ country: filters.country.filter(x => x !== v) }) }),
  )
  filters.sponsor.forEach(v =>
    chips.push({ k: `o:${v}`, label: v, remove: () => set({ sponsor: filters.sponsor.filter(x => x !== v) }) }),
  )
  ;(filters.label ?? []).forEach(v =>
    chips.push({ k: `l:${v}`, label: `Target: ${v}`, remove: () => set({ label: (filters.label ?? []).filter(x => x !== v) }) }),
  )
  filters.enr.forEach(v =>
    chips.push({
      k: `e:${v}`,
      label: `Enrollment ${ENROLLMENT_BINS.find(b => b.key === v)?.label ?? v}`,
      remove: () => set({ enr: filters.enr.filter(x => x !== v) }),
    }),
  )
  if (filters.yearFrom !== null || filters.yearTo !== null) {
    const range = filters.yearFrom === filters.yearTo ? filters.yearFrom : `${filters.yearFrom ?? '…'}–${filters.yearTo ?? '…'}`
    chips.push({ k: 'y', label: `Started ${range}`, remove: () => set({ yearFrom: null, yearTo: null }) })
  }
  if (filters.text.trim()) {
    chips.push({ k: 't', label: `“${filters.text.trim()}”`, remove: () => set({ text: '' }) })
  }
  return chips
}

export default function Dashboard({ entry, filters, setFilters, filtered, sorted, sort, dir, onSort, onExport }) {
  const { records } = entry
  const set = patch => setFilters(f => ({ ...f, ...patch }))
  const toggle = dim => key => setFilters(f => ({ ...f, [dim]: toggleIn(f[dim] ?? [], key) }))

  const statusCounts  = useMemo(() => facet(filtered, EMPTY_FILTERS, [], r => r.status), [filtered])
  const phaseCounts   = useMemo(() => facet(filtered, EMPTY_FILTERS, [], r => r.phases), [filtered])
  const clsCounts     = useMemo(() => facet(filtered, EMPTY_FILTERS, [], r => r.sponsorClass), [filtered])
  const sponsorCounts = useMemo(() => facet(filtered, EMPTY_FILTERS, [], r => r.sponsor), [filtered])
  const countryCounts = useMemo(() => facet(filtered, EMPTY_FILTERS, [], r => r.countries), [filtered])
  const enrCounts     = useMemo(() => facet(filtered, EMPTY_FILTERS, [], r => enrollmentBin(r.enrollment)), [filtered])
  const condCounts    = useMemo(() => facet(filtered, EMPTY_FILTERS, [], r => r.conditions.map(c => c.trim())), [filtered])

  const stats       = useMemo(() => aggregateStudies(filtered), [filtered])
  const enrOutliers = useMemo(() => filtered.reduce((n, r) => n + (isEnrollmentOutlier(r.enrollment) ? 1 : 0), 0), [filtered])

  const phaseItems = PHASE_ORDER
    .filter(k => phaseCounts.get(k))
    .map(k => ({ key: k, label: PHASE_CONFIG[k].label, count: phaseCounts.get(k), color: PHASE_CONFIG[k].color }))

  const sponsorCfg = DIMENSION_CONFIG.sponsorClass
  const clsItems = sponsorCfg.order
    .filter(k => clsCounts.get(k))
    .map(k => ({ key: k, label: sponsorCfg.labels[k], count: clsCounts.get(k), color: sponsorCfg.colors[k] }))

  const sponsorItems = topN(sponsorCounts, 50).map(([k, n]) => ({ key: k, label: k, count: n }))
  const countryItems = topN(countryCounts, 50).map(([k, n]) => ({ key: k, label: k, count: n }))
  const enrItems = ENROLLMENT_BINS
    .filter(b => enrCounts.get(b.key))
    .map(b => ({
      key: b.key,
      label: b.label,
      count: enrCounts.get(b.key),
      muted: b.key === 'na',
      color: b.key === 'na' ? FACET_COLORS.enrollmentMuted : FACET_COLORS.enrollment,
    }))
  const condItems = topN(condCounts, 50).map(([k, n]) => ({ key: k, label: k, count: n }))

  function selectYear(year) {
    const selected = filters.yearFrom === year && filters.yearTo === year
    set({ yearFrom: selected ? null : year, yearTo: selected ? null : year })
  }

  function changeYearBound(key, year) {
    setFilters(previous => {
      const next = { ...previous, [key]: year }
      if (next.yearFrom !== null && next.yearTo !== null && next.yearFrom > next.yearTo) {
        next[key === 'yearFrom' ? 'yearTo' : 'yearFrom'] = year
      }
      return next
    })
  }

  function cellClick(phase, status) {
    const same = filters.phase.length === 1 && filters.phase[0] === phase && filters.status.length === 1 && filters.status[0] === status
    set(same ? { phase: [], status: [] } : { phase: [phase], status: [status] })
  }

  const chips = buildFilterChips(filters, set)

  return (
    <div className="space-y-5">
      {hasFilters(filters) && (
        <div
          className="flex flex-wrap items-center gap-2 bg-white border border-slate-200/90 rounded-xl px-3.5 py-2.5 shadow-card no-print"
          aria-label="Active filters"
          role="group"
        >
          <span className="section-kicker mr-1">Active filters</span>
          {chips.map(c => (
            <button
              key={c.k}
              type="button"
              onClick={c.remove}
              className="inline-flex items-center gap-1.5 max-w-[260px] text-xs font-medium bg-brand-50 text-brand-800 border border-brand-200 hover:bg-brand-100 rounded-full pl-3 pr-2 py-1 transition-colors"
            >
              <span className="truncate">{c.label}</span>
              <X className="w-3 h-3 flex-shrink-0" aria-hidden="true" />
              <span className="sr-only">remove filter</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => setFilters(EMPTY_FILTERS)}
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 underline underline-offset-2 ml-auto"
          >
            Clear all
          </button>
        </div>
      )}

      {chips.length > 0 && (
        <p className="print-only text-xs text-slate-700 [overflow-wrap:anywhere]">
          Active filters · {chips.map(chip => chip.label).join(' · ')}
        </p>
      )}

      {entry.field === 'target' && (
        <TargetPanel entry={entry} filters={filters} onToggleLabel={toggle('label')} />
      )}

      <KpiStrip
        query={entry.query}
        field={entry.field}
        siteQuery={entry.siteQuery}
        records={filtered}
        unfilteredTotal={records.length}
        filters={filters}
        onFilter={(dim, vals) => set({ [dim]: vals })}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 [&>*]:min-w-0">
        <StatusDonutChart counts={statusCounts} selected={filters.status} onToggle={toggle('status')} />
        <FacetList
          title="Development phase"
          subtitle="Multi-phase trials counted in each phase"
          items={phaseItems}
          selected={filters.phase}
          onToggle={toggle('phase')}
        />
        <FacetList
          title="Industry vs academic"
          subtitle="Lead sponsor type"
          items={clsItems}
          selected={filters.cls}
          onToggle={toggle('cls')}
          footnote="“Academic / Other” covers universities, hospitals and non-profits."
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 [&>*]:min-w-0">
        <div className="lg:col-span-2">
          <TimelineChart
            timelineByYear={stats.timelineByYear}
            yearFrom={filters.yearFrom}
            yearTo={filters.yearTo}
            availableYears={Object.keys(entry.stats.timelineByYear).filter(year => year !== '__no_date__')}
            onSelectYear={selectYear}
            onChangeBound={changeYearBound}
            onClear={() => set({ yearFrom: null, yearTo: null })}
          />
        </div>
        <FacetList
          title="Enrollment size"
          subtitle="Participants per trial"
          items={enrItems}
          selected={filters.enr}
          onToggle={toggle('enr')}
          maxRows={10}
          footnote={
            enrOutliers
              ? `${enrOutliers} trial${enrOutliers > 1 ? 's' : ''} with implausible enrollment (≥10M or placeholder values) excluded.`
              : undefined
          }
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 [&>*]:min-w-0">
        <FacetList
          title="Top sponsors"
          subtitle="By number of trials"
          items={sponsorItems}
          selected={filters.sponsor}
          onToggle={toggle('sponsor')}
          maxRows={8}
          color={FACET_COLORS.sponsor}
        />
        <FacetList
          title="Top countries"
          subtitle="Trials with ≥1 site in country"
          items={countryItems}
          selected={filters.country}
          onToggle={toggle('country')}
          maxRows={8}
          color={FACET_COLORS.country}
        />
        <FacetList
          title="Top conditions"
          subtitle="Filter by condition keyword"
          items={condItems}
          selected={condItems.some(i => i.key === filters.text.trim()) ? [filters.text.trim()] : []}
          onToggle={k => set({ text: filters.text.trim() === k ? '' : k })}
          maxRows={8}
          color={FACET_COLORS.condition}
        />
      </div>

      <PhaseStatusMatrix
        phaseStatusMatrix={stats.phaseStatusMatrix}
        selectedPhases={filters.phase}
        selectedStatuses={filters.status}
        onCellClick={cellClick}
      />

      <TrialTable
        rows={sorted}
        totalBeforeFilter={records.length}
        sort={sort}
        dir={dir}
        onSort={onSort}
        text={filters.text}
        onText={t => set({ text: t })}
        onExport={onExport}
        showTarget={entry.field === 'target'}
      />

      <section className="no-print space-y-2.5" aria-labelledby="more-dims-heading">
        <div className="flex items-baseline gap-2 flex-wrap pt-1">
          <h3 id="more-dims-heading" className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <span className="w-1 h-4 rounded-full bg-brand-700 inline-block" aria-hidden="true" />
            More dimensions
          </h3>
          <span className="text-xs text-slate-500">
            Route, intervention type, design, and eligibility (reflects active filters)
          </span>
        </div>
        <div className="space-y-2">
          {EXPLORER_DIMENSIONS.map(k => (
            <GroupedDimensionChart
              key={k}
              byGroup={stats.dimByGroup[k]}
              config={DIMENSION_CONFIG[k]}
              defaultExpanded={k === 'route'}
            />
          ))}
        </div>
      </section>
    </div>
  )
}
