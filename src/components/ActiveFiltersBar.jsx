import { Filter, X } from 'lucide-react'
import { DIMENSION_CONFIG, PHASE_CONFIG, STATUS_CONFIG } from '../utils/constants.js'
import { EMPTY_FILTERS, ENROLLMENT_BINS, hasFilters } from '../utils/filters.js'

export function buildFilterChips(filters, set) {
  const chips = []
  const addArr = (dim, prefix, labelFn) => {
    ;(filters[dim] ?? []).forEach(v =>
      chips.push({
        k: `${prefix}:${v}`,
        label: labelFn(v),
        remove: () => set({ [dim]: (filters[dim] ?? []).filter(x => x !== v) }),
      }),
    )
  }

  addArr('status', 's', v => STATUS_CONFIG[v]?.label ?? v)
  addArr('phase', 'p', v => PHASE_CONFIG[v]?.label ?? v)
  addArr('cls', 'c', v => DIMENSION_CONFIG.sponsorClass.labels[v] ?? v)
  addArr('country', 'n', v => `Country: ${v}`)
  addArr('sponsor', 'o', v => `Sponsor: ${v}`)
  addArr('condition', 'd', v => `Condition: ${v}`)
  addArr('intervention', 'iv', v => `Intervention: ${v}`)
  addArr('label', 'l', v => `Target: ${v}`)
  addArr('enr', 'e', v => `Enrollment ${ENROLLMENT_BINS.find(b => b.key === v)?.label ?? v}`)
  addArr('route', 'rt', v => `Route: ${DIMENSION_CONFIG.route.labels[v] ?? v}`)
  addArr('interventionType', 'it', v => `Type: ${DIMENSION_CONFIG.interventionType.labels[v] ?? v}`)
  addArr('studyType', 'st', v => DIMENSION_CONFIG.studyType.labels[v] ?? v)
  addArr('purpose', 'pu', v => `Purpose: ${DIMENSION_CONFIG.primaryPurpose.labels[v] ?? v}`)
  addArr('ageGroup', 'ag', v => `Age: ${DIMENSION_CONFIG.ageGroup.labels[v] ?? v}`)
  addArr('sex', 'sx', v => `Sex: ${DIMENSION_CONFIG.sex.labels[v] ?? v}`)
  addArr('masking', 'mk', v => `Masking: ${DIMENSION_CONFIG.masking.labels[v] ?? v}`)
  addArr('allocation', 'al', v => `Allocation: ${DIMENSION_CONFIG.allocation.labels[v] ?? v}`)

  if (filters.yearFrom !== null || filters.yearTo !== null) {
    const range =
      filters.yearFrom === filters.yearTo
        ? filters.yearFrom
        : `${filters.yearFrom ?? '…'}–${filters.yearTo ?? '…'}`
    chips.push({ k: 'y', label: `Started ${range}`, remove: () => set({ yearFrom: null, yearTo: null }) })
  }
  if (filters.text?.trim()) {
    chips.push({ k: 't', label: `Search “${filters.text.trim()}”`, remove: () => set({ text: '' }) })
  }
  return chips
}

export default function ActiveFiltersBar({ filters, setFilters }) {
  if (!hasFilters(filters)) return null
  const set = patch => setFilters(f => ({ ...f, ...patch }))
  const chips = buildFilterChips(filters, set)

  return (
    <>
      <div
        className="card-solid flex flex-wrap items-center gap-2 px-4 py-3 no-print"
        aria-label="Active filters"
        role="group"
      >
        <span className="section-kicker inline-flex items-center gap-1.5 mr-1">
          <Filter className="w-3.5 h-3.5 text-[#4be1d2]" aria-hidden="true" />
          Active filters
        </span>
        {chips.map(c => (
          <button
            key={c.k}
            type="button"
            onClick={c.remove}
            className="pill-badge pill-cyan max-w-[260px] hover:bg-[#4be1d2]/25 transition-colors cursor-pointer"
          >
            <span className="truncate">{c.label}</span>
            <X className="w-3 h-3 flex-shrink-0" aria-hidden="true" />
            <span className="sr-only">remove filter</span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => setFilters(EMPTY_FILTERS)}
          className="text-xs font-semibold text-[#adbbce] hover:text-[#4be1d2] underline underline-offset-2 ml-auto transition-colors"
        >
          Clear all
        </button>
      </div>
      {chips.length > 0 && (
        <p className="print-only text-xs text-slate-700 [overflow-wrap:anywhere]">
          Active filters · {chips.map(chip => chip.label).join(' · ')}
        </p>
      )}
    </>
  )
}
