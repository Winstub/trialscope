import { useMemo } from 'react'
import KpiStrip from './KpiStrip.jsx'
import FacetList from './FacetList.jsx'
import StatusDonutChart from './StatusDonutChart.jsx'
import TimelineChart from './TimelineChart.jsx'
import PhaseStatusMatrix from './PhaseStatusMatrix.jsx'
import SponsorPhaseChart from './SponsorPhaseChart.jsx'
import TargetPanel from './TargetPanel.jsx'
import GroupedDimensionChart from './GroupedDimensionChart.jsx'
import { aggregateStudies } from '../utils/api.js'
import {
  ENROLLMENT_BINS,
  enrollmentBin,
  facet,
  facetDimensionByGroup,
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
} from '../utils/constants.js'
import { FACET_COLORS } from '../utils/tokens.js'

/**
 * Executive Overview tab:
 * - 4-column KPI strip with yearly sparklines
 * - Smooth gradient trial timeline + thick Status donut
 * - Phase x Status matrix
 * - Sponsor-by-Phase Competitive Landscape chart
 * - Sibling-preserving cross-filterable panels (Conditions, Interventions, Sponsors, Phase, Funder, Enrollment)
 * - Cross-filterable More Dimensions charts
 */
export default function Dashboard({ entry, filters, setFilters, filtered }) {
  const { records } = entry
  const set = patch => setFilters(f => ({ ...f, ...patch }))
  const toggle = dim => key => setFilters(f => ({ ...f, [dim]: toggleIn(f[dim] ?? [], key) }))

  // Compute sibling-preserving facet counts from `records` skipping each facet's own dimension!
  const statusCounts  = useMemo(() => facet(records, filters, ['status'],       r => r.status), [records, filters])
  const phaseCounts   = useMemo(() => facet(records, filters, ['phase'],        r => r.phases), [records, filters])
  const clsCounts     = useMemo(() => facet(records, filters, ['cls'],          r => r.sponsorClass), [records, filters])
  const sponsorCounts = useMemo(() => facet(records, filters, ['sponsor'],      r => r.sponsor), [records, filters])
  const enrCounts     = useMemo(() => facet(records, filters, ['enr'],          r => enrollmentBin(r.enrollment)), [records, filters])
  const condCounts    = useMemo(() => facet(records, filters, ['condition'],    r => r.conditions.map(c => c.trim())), [records, filters])
  const intrCounts    = useMemo(() => facet(records, filters, ['intervention'], r => r.interventions ?? []), [records, filters])

  // Sibling-preserving grouped counts for "More dimensions"
  const explorerGroups = useMemo(() => {
    const out = {}
    for (const dimKey of EXPLORER_DIMENSIONS) {
      out[dimKey] = facetDimensionByGroup(records, filters, dimKey)
    }
    return out
  }, [records, filters])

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
  const condItems    = topN(condCounts, 50).map(([k, n]) => ({ key: k, label: k, count: n }))
  const intrItems    = topN(intrCounts, 50).map(([k, n]) => ({ key: k, label: k, count: n }))
  const enrItems = ENROLLMENT_BINS
    .filter(b => enrCounts.get(b.key))
    .map(b => ({
      key: b.key,
      label: b.label,
      count: enrCounts.get(b.key),
      muted: b.key === 'na',
      color: b.key === 'na' ? FACET_COLORS.enrollmentMuted : FACET_COLORS.enrollment,
    }))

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
    const same =
      filters.phase.length === 1 &&
      filters.phase[0] === phase &&
      filters.status.length === 1 &&
      filters.status[0] === status
    set(same ? { phase: [], status: [] } : { phase: [phase], status: [status] })
  }

  const isFiltered = hasFilters(filters)

  return (
    <div className="space-y-5">
      {entry.field === 'target' && (
        <TargetPanel entry={entry} filters={filters} onToggleLabel={toggle('label')} />
      )}

      {/* 4-Column Executive KPI Strip with yearly sparklines */}
      <KpiStrip
        query={entry.query}
        field={entry.field}
        siteQuery={entry.siteQuery}
        records={filtered}
        unfilteredTotal={records.length}
        filters={filters}
        onFilter={(dim, vals) => set({ [dim]: vals })}
      />

      {/* Timeline Area/Line + Status Donut */}
      <div className="chart-grid-12 [&>*]:min-w-0">
        <div className="col-span-8">
          <TimelineChart
            timelineByYear={stats.timelineByYear}
            unfilteredTimelineByYear={isFiltered ? entry.stats.timelineByYear : null}
            yearFrom={filters.yearFrom}
            yearTo={filters.yearTo}
            availableYears={Object.keys(entry.stats.timelineByYear).filter(year => year !== '__no_date__')}
            onSelectYear={selectYear}
            onChangeBound={changeYearBound}
            onClear={() => set({ yearFrom: null, yearTo: null })}
          />
        </div>
        <div className="col-span-4">
          <StatusDonutChart counts={statusCounts} selected={filters.status} onToggle={toggle('status')} />
        </div>
      </div>

      {/* Phase x Status Matrix */}
      <PhaseStatusMatrix
        phaseStatusMatrix={stats.phaseStatusMatrix}
        selectedPhases={filters.phase}
        selectedStatuses={filters.status}
        onCellClick={cellClick}
      />

      {/* Sponsor-by-Phase Competitive Landscape + Phase & Funder Breakdown */}
      <div className="chart-grid-12 [&>*]:min-w-0">
        <div className="col-span-8">
          <SponsorPhaseChart
            records={filtered}
            selectedSponsors={filters.sponsor}
            onToggleSponsor={toggle('sponsor')}
          />
        </div>
        <div className="col-span-4 space-y-[19px]">
          <FacetList
            title="Development Phase"
            subtitle="Multi-phase trials counted in each phase"
            items={phaseItems}
            selected={filters.phase}
            onToggle={toggle('phase')}
          />
        </div>
      </div>

      {/* Cross-filterable Top Conditions, Interventions, Sponsors */}
      <div className="chart-grid-3 [&>*]:min-w-0">
        <FacetList
          title="Top Conditions"
          subtitle="Independent condition facet (preserves table search)"
          items={condItems}
          selected={filters.condition}
          onToggle={toggle('condition')}
          maxRows={8}
          color={FACET_COLORS.condition}
        />
        <FacetList
          title="Top Interventions"
          subtitle="Drug, biologic, device, or procedure agents"
          items={intrItems}
          selected={filters.intervention}
          onToggle={toggle('intervention')}
          maxRows={8}
          color={FACET_COLORS.intervention}
        />
        <FacetList
          title="Top Lead Sponsors"
          subtitle="By number of matching trials"
          items={sponsorItems}
          selected={filters.sponsor}
          onToggle={toggle('sponsor')}
          maxRows={8}
          color={FACET_COLORS.sponsor}
        />
      </div>

      {/* Industry vs Academic & Enrollment Distribution */}
      <div className="chart-grid-2 [&>*]:min-w-0">
        <FacetList
          title="Sponsor / Funder Type"
          subtitle="Industry vs academic, NIH, federal, and networks"
          items={clsItems}
          selected={filters.cls}
          onToggle={toggle('cls')}
          footnote="“Academic / Other” covers universities, medical centers, and non-profits."
        />
        <FacetList
          title="Enrollment Size"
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

      {/* Cross-filterable More Dimensions */}
      <section className="no-print space-y-3" aria-labelledby="more-dims-heading">
        <div className="flex items-baseline gap-2.5 flex-wrap pt-2">
          <h2 id="more-dims-heading" className="section-h2 flex items-center gap-2.5">
            <span
              className="w-1.5 h-5 rounded-full bg-[#4be1d2] inline-block shadow-[0_0_10px_rgba(75,225,210,0.7)]"
              aria-hidden="true"
            />
            More Dimensions
          </h2>
          <span className="text-xs text-[#93a4bb]">
            Route, intervention type, study design, and eligibility · click any bar or pill to cross-filter
          </span>
        </div>
        <div className="space-y-3">
          {EXPLORER_DIMENSIONS.map(k => {
            const cfg = DIMENSION_CONFIG[k]
            const filterKey = cfg.filterKey
            return (
              <GroupedDimensionChart
                key={k}
                byGroup={explorerGroups[k]}
                config={cfg}
                selected={filters[filterKey] ?? []}
                onToggle={toggle(filterKey)}
                defaultExpanded={k === 'route'}
              />
            )
          })}
        </div>
      </section>
    </div>
  )
}
