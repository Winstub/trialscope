import { useMemo, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Search,
} from 'lucide-react'
import { PHASE_CONFIG, PHASE_ORDER, STATUS_CONFIG, DIMENSION_CONFIG } from '../utils/constants.js'
import { formatDate } from '../utils/api.js'
import { isEnrollmentOutlier } from '../utils/filters.js'
import { fmt } from '../utils/format.js'
import { CHART_TOKENS, PHASE_BADGE_TONE, STATUS_BADGE_TONE } from '../utils/tokens.js'
import TargetBadge from './TargetBadge.jsx'

const PAGE_SIZE = 25

const COLUMNS = [
  { key: 'id',         label: 'NCT ID' },
  { key: 'title',      label: 'Study Title' },
  { key: 'label',      label: 'Target', targetOnly: true },
  { key: 'phase',      label: 'Phase' },
  { key: 'status',     label: 'Status' },
  { key: 'sponsor',    label: 'Sponsor' },
  { key: 'conditions', label: 'Conditions', nosort: true },
  { key: 'enrollment', label: 'Enrollment', align: 'right' },
  { key: 'start',      label: 'Start' },
  { key: 'end',        label: 'Completion' },
]

export function StatusPill({ status }) {
  const cfg = STATUS_CONFIG[status]
  const tone = STATUS_BADGE_TONE[status] ?? 'pill-neutral'
  return (
    <span className={`pill-badge ${tone}`}>
      <span
        className="w-1.5 h-1.5 rounded-full flex-shrink-0"
        style={{ backgroundColor: cfg?.color ?? CHART_TOKENS.fallbackColor }}
        aria-hidden="true"
      />
      {cfg?.label ?? status}
    </span>
  )
}

export function PhasePills({ phases }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {[...phases]
        .sort((a, b) => PHASE_ORDER.indexOf(a) - PHASE_ORDER.indexOf(b))
        .map(p => (
          <span key={p} className={`pill-badge ${PHASE_BADGE_TONE[p] ?? 'pill-neutral'}`}>
            {PHASE_CONFIG[p]?.shortLabel ?? p}
          </span>
        ))}
    </span>
  )
}

function Conditions({ list }) {
  if (!list.length) return <span className="text-[#93a4bb]">—</span>
  return (
    <span className="line-clamp-2 text-[#adbbce]" title={list.join('; ')}>
      {list.slice(0, 2).join('; ')}
      {list.length > 2 && <span className="text-[#93a4bb]"> +{list.length - 2}</span>}
    </span>
  )
}

function Enroll({ r }) {
  if (!r.enrollment) return <span className="text-[#93a4bb]">—</span>
  if (isEnrollmentOutlier(r.enrollment)) {
    return (
      <span
        className="text-[#ffc17a] font-medium"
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
      {r.enrollmentType === 'ESTIMATED' && <span className="text-[#93a4bb]">*</span>}
    </span>
  )
}

export default function TrialTable({
  rows,
  totalBeforeFilter,
  sort,
  dir,
  onSort,
  text,
  onText,
  onExport,
  bookmarks = [],
  onToggleBookmark,
  onSelectTrial,
  selectedTrialId = null,
  showTarget = false,
}) {
  const columns = COLUMNS.filter(c => showTarget || !c.targetOnly)
  const [savedOnly, setSavedOnly] = useState(false)
  const bookmarkSet = useMemo(() => new Set(bookmarks), [bookmarks])

  const displayRows = useMemo(
    () => (savedOnly ? rows.filter(r => bookmarkSet.has(r.id)) : rows),
    [rows, savedOnly, bookmarkSet],
  )

  const savedInCurrent = useMemo(
    () => rows.reduce((n, r) => n + (bookmarkSet.has(r.id) ? 1 : 0), 0),
    [rows, bookmarkSet],
  )

  const [pageState, setPageState] = useState({ rows: displayRows, sort, dir, page: 0 })
  if (pageState.rows !== displayRows || pageState.sort !== sort || pageState.dir !== dir) {
    setPageState({ rows: displayRows, sort, dir, page: 0 })
  }
  const setPage = page => setPageState({ rows: displayRows, sort, dir, page })

  const pages = Math.max(1, Math.ceil(displayRows.length / PAGE_SIZE))
  const cur = Math.min(pageState.page, pages - 1)
  const slice = useMemo(
    () => displayRows.slice(cur * PAGE_SIZE, cur * PAGE_SIZE + PAGE_SIZE),
    [displayRows, cur],
  )
  const sponsorColors = DIMENSION_CONFIG.sponsorClass.colors
  const sponsorLabels = DIMENSION_CONFIG.sponsorClass.labels

  return (
    <section className="card print-table overflow-hidden" aria-labelledby="trials-h">
      {/* Header & Controls */}
      <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center gap-3.5 justify-between border-b border-[#1d2a3a]">
        <div>
          <h2 id="trials-h" className="section-h2">Clinical Trials Directory</h2>
          <p className="card-sub tabular-nums">
            {fmt(displayRows.length)}
            {displayRows.length !== totalBeforeFilter && ` of ${fmt(totalBeforeFilter)}`} trials
            <span className="no-print"> · click any row to inspect full details · * estimated enrollment</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 no-print">
          <div className="relative flex-1 sm:flex-none sm:w-72">
            <label htmlFor="table-filter" className="sr-only">Search trials in table</label>
            <Search
              className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#93a4bb] pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="table-filter"
              type="search"
              value={text}
              onChange={e => onText(e.target.value)}
              placeholder="Search title, NCT, sponsor, drug…"
              className="ctrl-input pl-10 pr-3 w-full"
            />
          </div>

          <button
            type="button"
            onClick={() => setSavedOnly(s => !s)}
            aria-pressed={savedOnly}
            className={`h-[41px] px-3.5 rounded-[10px] border text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-all tabular-nums ${
              savedOnly
                ? 'bg-[#ffc17a]/15 border-[#ffc17a]/60 text-[#ffc17a]'
                : 'bg-[#111d2def] border-[#2b394c] text-[#adbbce] hover:border-[#3d526e] hover:text-[#f3f7fc]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${savedOnly ? 'fill-current' : ''}`} aria-hidden="true" />
            <span>Saved ({fmt(savedInCurrent)})</span>
          </button>

          <button
            type="button"
            onClick={onExport}
            disabled={displayRows.length === 0}
            className="btn-secondary"
            title="Export filtered trials to CSV"
          >
            <Download className="w-4 h-4 text-[#4be1d2]" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {displayRows.length === 0 ? (
        <div className="p-12 text-center">
          <p className="text-sm font-semibold text-[#f3f7fc]">
            {savedOnly ? 'No bookmarked trials match the active filters.' : 'No trials match the current filters.'}
          </p>
          <p className="text-xs text-[#93a4bb] mt-1.5">
            {savedOnly
              ? 'Click the bookmark icon on any trial row or inside the detail drawer to save studies.'
              : 'Try removing an active filter chip or clearing the table search box.'}
          </p>
          {savedOnly && (
            <button
              type="button"
              onClick={() => setSavedOnly(false)}
              className="mt-4 btn-secondary btn-compact"
            >
              Show all {fmt(rows.length)} matching trials
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop & Print table */}
          <div className="overflow-x-auto hidden md:block print:block print:overflow-visible">
            <table className="obs-table">
              <thead>
                <tr>
                  <th scope="col" className="w-10 no-print">
                    <span className="sr-only">Save</span>
                  </th>
                  {columns.map(c => {
                    const active = sort === c.key
                    return (
                      <th
                        key={c.key}
                        scope="col"
                        aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                        className={`whitespace-nowrap ${c.align === 'right' ? 'text-right' : 'text-left'}`}
                      >
                        {c.nosort ? (
                          c.label
                        ) : (
                          <button
                            type="button"
                            onClick={() => onSort(c.key)}
                            className={`inline-flex items-center gap-1 uppercase tracking-[0.06em] hover:text-[#f3f7fc] transition-colors ${
                              active ? 'text-[#4be1d2]' : ''
                            }`}
                          >
                            {c.label}
                            {active ? (
                              dir === 'asc' ? (
                                <ArrowUp className="w-3.5 h-3.5 text-[#4be1d2]" aria-hidden="true" />
                              ) : (
                                <ArrowDown className="w-3.5 h-3.5 text-[#4be1d2]" aria-hidden="true" />
                              )
                            ) : (
                              <ArrowUpDown className="w-3 h-3 text-[#60738e]" aria-hidden="true" />
                            )}
                          </button>
                        )}
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {slice.map(r => {
                  const isSaved = bookmarkSet.has(r.id)
                  const isSelected = selectedTrialId === r.id
                  return (
                    <tr
                      key={r.id}
                      onClick={() => onSelectTrial?.(r)}
                      className={`cursor-pointer ${isSelected ? '!bg-[#192b41]' : ''}`}
                    >
                      <td className="no-print" onClick={e => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => onToggleBookmark?.(r.id)}
                          aria-pressed={isSaved}
                          aria-label={isSaved ? `Remove bookmark for ${r.id}` : `Bookmark ${r.id}`}
                          className={`p-1.5 rounded-lg transition-colors ${
                            isSaved
                              ? 'text-[#ffc17a] hover:bg-[#ffc17a]/15'
                              : 'text-[#60738e] hover:text-[#f3f7fc] hover:bg-[#22344c]'
                          }`}
                        >
                          <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
                        </button>
                      </td>
                      <td className="whitespace-nowrap">
                        <a
                          href={`https://clinicaltrials.gov/study/${r.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={e => e.stopPropagation()}
                          className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#4be1d2] hover:text-[#7cf0e4] hover:underline"
                        >
                          {r.id}
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          <span className="sr-only">(opens ClinicalTrials.gov)</span>
                        </a>
                      </td>
                      <td className="min-w-[220px] max-w-xs leading-snug font-medium text-[#f3f7fc]">
                        <span className="line-clamp-2" title={r.title}>{r.title}</span>
                      </td>
                      {showTarget && (
                        <td>
                          <TargetBadge target={r.target} />
                        </td>
                      )}
                      <td>
                        <PhasePills phases={r.phases} />
                      </td>
                      <td>
                        <StatusPill status={r.status} />
                      </td>
                      <td className="min-w-[135px] max-w-[180px]">
                        <span className="flex items-start gap-2 text-[#adbbce]">
                          <span
                            className="mt-1.5 w-2 h-2 rounded-full flex-shrink-0"
                            style={{ backgroundColor: sponsorColors[r.sponsorClass] ?? CHART_TOKENS.fallbackColor }}
                            title={sponsorLabels[r.sponsorClass] ?? r.sponsorClass}
                          />
                          <span className="line-clamp-2 leading-snug" title={r.sponsor}>{r.sponsor}</span>
                        </span>
                      </td>
                      <td className="min-w-[130px] max-w-[190px] leading-snug">
                        <Conditions list={r.conditions} />
                      </td>
                      <td className="text-right tabular-nums text-[#f3f7fc] whitespace-nowrap font-medium">
                        <Enroll r={r} />
                      </td>
                      <td className="whitespace-nowrap tabular-nums text-[#adbbce]">{formatDate(r.startDate)}</td>
                      <td className="whitespace-nowrap tabular-nums text-[#adbbce]">{formatDate(r.endDate)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <ul className="md:hidden print:hidden divide-y divide-[#1d2a3a]">
            <li className="px-4 py-3 bg-[#0d1725] flex items-center gap-2 text-xs text-[#93a4bb]">
              <label htmlFor="m-sort" className="font-semibold uppercase tracking-wider">Sort</label>
              <select
                id="m-sort"
                value={sort ?? ''}
                onChange={e => onSort(e.target.value || null, true)}
                className="ctrl-input !h-[34px] px-2.5 text-xs"
              >
                <option value="" className="bg-[#101a29]">Relevance</option>
                {columns
                  .filter(c => !c.nosort)
                  .map(c => (
                    <option key={c.key} value={c.key} className="bg-[#101a29]">
                      {c.label}
                    </option>
                  ))}
              </select>
              <button
                type="button"
                onClick={() => sort && onSort(sort)}
                disabled={!sort}
                className="btn-secondary btn-compact !px-2.5"
                aria-label={`Sort direction: ${dir === 'asc' ? 'ascending' : 'descending'}. Toggle`}
              >
                {dir === 'asc' ? (
                  <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </li>
            {slice.map(r => {
              const isSaved = bookmarkSet.has(r.id)
              return (
                <li
                  key={r.id}
                  onClick={() => onSelectTrial?.(r)}
                  className="p-4 space-y-2.5 hover:bg-[#182638] cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation()
                          onToggleBookmark?.(r.id)
                        }}
                        aria-pressed={isSaved}
                        aria-label={isSaved ? `Remove bookmark for ${r.id}` : `Bookmark ${r.id}`}
                        className={isSaved ? 'text-[#ffc17a]' : 'text-[#60738e]'}
                      >
                        <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
                      </button>
                      <span className="font-mono text-xs font-semibold text-[#4be1d2]">{r.id}</span>
                    </div>
                    <span className="flex items-center gap-1.5">
                      {showTarget && <TargetBadge target={r.target} />}
                      <StatusPill status={r.status} />
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[#f3f7fc] leading-snug break-words">{r.title}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <PhasePills phases={r.phases} />
                    <span className="text-xs text-[#adbbce] break-words">{r.sponsor}</span>
                  </div>
                  <p className="text-xs text-[#93a4bb] tabular-nums">
                    {formatDate(r.startDate)} → {formatDate(r.endDate)} · <Enroll r={r} /> participants
                  </p>
                </li>
              )
            })}
          </ul>

          {/* Pagination footer */}
          <div className="px-5 py-3.5 border-t border-[#1d2a3a] flex flex-wrap items-center justify-between gap-3 text-xs text-[#93a4bb] no-print">
            <span className="tabular-nums">
              Showing <strong className="text-[#f3f7fc]">{fmt(cur * PAGE_SIZE + 1)}–{fmt(Math.min(displayRows.length, (cur + 1) * PAGE_SIZE))}</strong> of{' '}
              <strong className="text-[#f3f7fc]">{fmt(displayRows.length)}</strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="btn-secondary btn-compact !px-2.5"
                disabled={cur === 0}
                onClick={() => setPage(cur - 1)}
                aria-label="Previous page"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <span className="px-2 tabular-nums font-semibold text-[#f3f7fc]">
                Page {fmt(cur + 1)} / {fmt(pages)}
              </span>
              <button
                type="button"
                className="btn-secondary btn-compact !px-2.5"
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
              className="font-semibold text-[#4be1d2] hover:text-[#7cf0e4] hover:underline"
            >
              Export {fmt(rows.length)} filtered as CSV
            </button>
          </div>
        </>
      )}
    </section>
  )
}
