import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, ExternalLink, Search, ChevronLeft, ChevronRight } from 'lucide-react'
import { PHASE_CONFIG, PHASE_ORDER, STATUS_CONFIG, DIMENSION_CONFIG } from '../utils/constants.js'
import { formatDate } from '../utils/api.js'
import { isEnrollmentOutlier } from '../utils/filters.js'
import { fmt } from '../utils/format.js'
import { CHART_TOKENS } from '../utils/tokens.js'

const PAGE_SIZE = 25

const COLUMNS = [
  { key: 'id',         label: 'NCT ID' },
  { key: 'title',      label: 'Title' },
  { key: 'phase',      label: 'Phase' },
  { key: 'status',     label: 'Status' },
  { key: 'sponsor',    label: 'Sponsor' },
  { key: 'conditions', label: 'Conditions', nosort: true },
  { key: 'enrollment', label: 'Enrollment', align: 'right' },
  { key: 'start',      label: 'Start' },
  { key: 'end',        label: 'Completion' },
]

function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status]
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 whitespace-nowrap">
      <span
        className="w-2 h-2 rounded-full flex-shrink-0"
        style={{ backgroundColor: cfg?.color ?? CHART_TOKENS.fallbackColor }}
        aria-hidden="true"
      />
      {cfg?.label ?? status}
    </span>
  )
}

function PhaseChips({ phases }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {[...phases]
        .sort((a, b) => PHASE_ORDER.indexOf(a) - PHASE_ORDER.indexOf(b))
        .map(p => {
          const color = PHASE_CONFIG[p]?.color ?? CHART_TOKENS.fallbackColor
          return (
            <span
              key={p}
              className="px-1.5 py-0.5 rounded text-[11px] font-semibold whitespace-nowrap text-slate-800"
              style={{
                backgroundColor: `${color}14`,
                boxShadow: `inset 2px 0 0 ${color}`,
              }}
            >
              {PHASE_CONFIG[p]?.shortLabel ?? p}
            </span>
          )
        })}
    </span>
  )
}

function Conditions({ list }) {
  if (!list.length) return <span className="text-slate-500">—</span>
  return (
    <span className="line-clamp-2" title={list.join('; ')}>
      {list.slice(0, 2).join('; ')}
      {list.length > 2 && <span className="text-slate-500"> +{list.length - 2}</span>}
    </span>
  )
}

function Enroll({ r }) {
  if (!r.enrollment) return <span className="text-slate-500">—</span>
  if (isEnrollmentOutlier(r.enrollment)) {
    return (
      <span
        className="text-amber-800 font-medium"
        title="Implausible reported value — excluded from enrollment totals, median and distribution"
      >
        {fmt(r.enrollment)}
        <span aria-hidden="true"> ⚠</span>
        <span className="sr-only"> (implausible, excluded from totals)</span>
      </span>
    )
  }
  return (
    <span title={r.enrollmentType === 'ESTIMATED' ? 'Estimated enrollment' : 'Actual enrollment'}>
      {fmt(r.enrollment)}
      {r.enrollmentType === 'ESTIMATED' && <span className="text-slate-500">*</span>}
    </span>
  )
}

export default function TrialTable({ rows, totalBeforeFilter, sort, dir, onSort, text, onText, onExport }) {
  // Derive page reset cleanly when rows/sort/dir change (no setState-in-effect).
  const [pageState, setPageState] = useState({ rows, sort, dir, page: 0 })
  const page = pageState.rows === rows && pageState.sort === sort && pageState.dir === dir ? pageState.page : 0
  const setPage = next => setPageState({ rows, sort, dir, page: next })

  // Debounced keyword input that stays synced with external filter clears/clicks.
  const [prevText, setPrevText] = useState(text)
  const [draft, setDraft] = useState(text)
  const debounceRef = useRef(null)

  if (text !== prevText) {
    setPrevText(text)
    setDraft(text)
  }

  useEffect(() => {
    clearTimeout(debounceRef.current)
    return () => clearTimeout(debounceRef.current)
  }, [text])

  function handleDraftChange(next) {
    setDraft(next)
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      if (next !== text) onText(next)
    }, 250)
  }

  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const cur = Math.min(page, pages - 1)
  const slice = useMemo(() => rows.slice(cur * PAGE_SIZE, cur * PAGE_SIZE + PAGE_SIZE), [rows, cur])
  const sponsorColors = DIMENSION_CONFIG.sponsorClass.colors
  const sponsorLabels = DIMENSION_CONFIG.sponsorClass.labels

  return (
    <section className="card overflow-hidden" aria-labelledby="trials-h">
      <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3 justify-between border-b border-slate-100">
        <div>
          <h3 id="trials-h" className="card-title">Trials</h3>
          <p className="card-sub tabular-nums">
            {fmt(rows.length)}
            {rows.length !== totalBeforeFilter && ` of ${fmt(totalBeforeFilter)}`} trials · click a column to sort · * estimated enrollment
          </p>
        </div>
        <div className="relative w-full sm:w-72 no-print">
          <label htmlFor="table-filter" className="sr-only">Filter trials by keyword</label>
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" aria-hidden="true" />
          <input
            id="table-filter"
            type="search"
            value={draft}
            onChange={e => handleDraftChange(e.target.value)}
            placeholder="Filter by title, NCT, sponsor, condition…"
            className="pl-8 pr-3 py-2 w-full text-sm rounded-xl border border-slate-300 hover:border-slate-400 bg-white text-slate-900 placeholder:text-slate-500 transition-colors"
          />
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="p-10 text-center">
          <p className="text-sm font-medium text-slate-700">No trials match the current filters.</p>
          <p className="text-xs text-slate-500 mt-1">Try removing a filter chip above or clearing the table search box.</p>
        </div>
      ) : (
        <>
          {/* Desktop & Print table */}
          <div className="overflow-x-auto hidden md:block print:block">
            <table className="w-full text-[13px]">
              <thead className="bg-slate-50/90 border-b border-slate-200/80 text-xs text-slate-600">
                <tr>
                  {COLUMNS.map(c => {
                    const active = sort === c.key
                    return (
                      <th
                        key={c.key}
                        scope="col"
                        aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                        className={`px-3 py-2.5 font-semibold whitespace-nowrap ${c.align === 'right' ? 'text-right' : 'text-left'}`}
                      >
                        {c.nosort ? (
                          c.label
                        ) : (
                          <button
                            type="button"
                            onClick={() => onSort(c.key)}
                            className={`inline-flex items-center gap-1 hover:text-slate-900 transition-colors ${active ? 'text-slate-900' : ''}`}
                          >
                            {c.label}
                            {active
                              ? dir === 'asc'
                                ? <ArrowUp className="w-3 h-3 text-brand-700" aria-hidden="true" />
                                : <ArrowDown className="w-3 h-3 text-brand-700" aria-hidden="true" />
                              : <ArrowUpDown className="w-3 h-3 text-slate-400" aria-hidden="true" />}
                          </button>
                        )}
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {slice.map(r => (
                  <tr key={r.id} className="hover:bg-slate-50/80 align-top transition-colors">
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <a
                        href={`https://clinicaltrials.gov/study/${r.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-brand-700 hover:text-brand-800 hover:underline"
                      >
                        {r.id}
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        <span className="sr-only">(opens ClinicalTrials.gov)</span>
                      </a>
                    </td>
                    <td className="px-3 py-2.5 min-w-[210px] max-w-xs text-slate-900 leading-snug">
                      <span className="line-clamp-2" title={r.title}>{r.title}</span>
                    </td>
                    <td className="px-3 py-2.5"><PhaseChips phases={r.phases} /></td>
                    <td className="px-3 py-2.5"><StatusBadge status={r.status} /></td>
                    <td className="px-3 py-2.5 min-w-[130px] max-w-[175px]">
                      <span className="flex items-start gap-1.5 text-slate-700">
                        <span
                          className="mt-1.5 w-2 h-2 rounded-full flex-shrink-0"
                          style={{ backgroundColor: sponsorColors[r.sponsorClass] ?? CHART_TOKENS.fallbackColor }}
                          title={sponsorLabels[r.sponsorClass] ?? r.sponsorClass}
                        />
                        <span className="line-clamp-2 leading-snug" title={r.sponsor}>{r.sponsor}</span>
                      </span>
                    </td>
                    <td className="px-3 py-2.5 min-w-[130px] max-w-[190px] text-slate-700 leading-snug">
                      <Conditions list={r.conditions} />
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-slate-800 whitespace-nowrap">
                      <Enroll r={r} />
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap tabular-nums text-slate-700">{formatDate(r.startDate)}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap tabular-nums text-slate-700">{formatDate(r.endDate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="md:hidden print:hidden divide-y divide-slate-100">
            <li className="px-4 py-2.5 bg-slate-50/90 flex items-center gap-2 text-xs text-slate-600">
              <label htmlFor="m-sort" className="font-medium">Sort</label>
              <select
                id="m-sort"
                value={sort ?? ''}
                onChange={e => onSort(e.target.value || null, true)}
                className="rounded-lg border border-slate-300 bg-white py-1 px-2 text-xs text-slate-800"
              >
                <option value="">Relevance</option>
                {COLUMNS.filter(c => !c.nosort).map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
              </select>
              <button
                type="button"
                onClick={() => sort && onSort(sort)}
                disabled={!sort}
                className="p-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 disabled:opacity-40"
                aria-label={`Sort direction: ${dir === 'asc' ? 'ascending' : 'descending'}. Toggle`}
              >
                {dir === 'asc' ? <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" /> : <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />}
              </button>
            </li>
            {slice.map(r => (
              <li key={r.id} className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <a
                    href={`https://clinicaltrials.gov/study/${r.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-brand-700 hover:underline"
                  >
                    {r.id}
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                  <StatusBadge status={r.status} />
                </div>
                <p className="text-sm font-medium text-slate-900 leading-snug break-words">{r.title}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <PhaseChips phases={r.phases} />
                  <span className="text-xs text-slate-600 break-words">{r.sponsor}</span>
                </div>
                <p className="text-xs text-slate-600 break-words"><Conditions list={r.conditions} /></p>
                <p className="text-xs text-slate-600 tabular-nums">
                  {formatDate(r.startDate)} → {formatDate(r.endDate)} · <Enroll r={r} /> participants
                </p>
              </li>
            ))}
          </ul>

          <div className="px-4 sm:px-5 py-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 no-print">
            <span className="tabular-nums">
              {fmt(cur * PAGE_SIZE + 1)}–{fmt(Math.min(rows.length, (cur + 1) * PAGE_SIZE))} of {fmt(rows.length)}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                className="btn-secondary px-2 py-1"
                disabled={cur === 0}
                onClick={() => setPage(cur - 1)}
                aria-label="Previous page"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="px-2 tabular-nums font-medium text-slate-700">
                Page {fmt(cur + 1)} / {fmt(pages)}
              </span>
              <button
                type="button"
                className="btn-secondary px-2 py-1"
                disabled={cur >= pages - 1}
                onClick={() => setPage(cur + 1)}
                aria-label="Next page"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              onClick={onExport}
              className="font-semibold text-brand-700 hover:text-brand-800 hover:underline"
            >
              Export these {fmt(rows.length)} as CSV
            </button>
          </div>
        </>
      )}
    </section>
  )
}
