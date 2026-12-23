import { useMemo } from 'react'
import { ExternalLink } from 'lucide-react'
import { median, topN } from '../utils/filters.js'
import { ctgovUrl, ctgovTitle } from '../utils/ctgov.js'
import { OPEN_STATUSES, STATUS_GROUP_CONFIG, STATUS_GROUP_ORDER } from '../utils/constants.js'
import { fmt, pct } from '../utils/format.js'

/** Count that links to the equivalent ClinicalTrials.gov search (new tab). */
function CountLink({ search, group, count, className = '' }) {
  const link = ctgovUrl({
    query: search.query,
    field: search.field,
    siteQuery: search.siteQuery,
    statuses: group ? STATUS_GROUP_CONFIG[group].statuses : [],
  })
  const t = ctgovTitle(count, link)
  return (
    <a
      href={link.url}
      target="_blank"
      rel="noopener noreferrer"
      title={t}
      aria-label={t}
      className={`group relative inline-block cursor-pointer hover:text-brand-700 hover:underline underline-offset-2 ${className}`}
    >
      {fmt(count)}
      <ExternalLink
        className="w-3 h-3 absolute -right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity"
        aria-hidden="true"
      />
    </a>
  )
}

function groupCounts(statusCounts) {
  const recruiting = OPEN_STATUSES.reduce((s, k) => s + (statusCounts[k] ?? 0), 0)
  const active = statusCounts.ACTIVE_NOT_RECRUITING ?? 0
  const total = Object.values(statusCounts).reduce((s, v) => s + v, 0)
  return { recruiting, active, no_longer: total - recruiting - active, total }
}

function summarizeSearch(search) {
  const n = search.records.length
  const sponsors = new Map()
  const countries = new Set()
  let industry = 0
  let late = 0
  const enrollments = []
  for (const r of search.records) {
    if (r.sponsorClass === 'INDUSTRY') industry++
    if (r.phases.includes('PHASE3') || r.phases.includes('PHASE4')) late++
    sponsors.set(r.sponsor, (sponsors.get(r.sponsor) ?? 0) + 1)
    r.countries.forEach(c => countries.add(c))
    if (r.enrollment > 0) enrollments.push(r.enrollment)
  }
  return {
    n,
    industry,
    late,
    countries: countries.size,
    med: median(enrollments),
    top: topN(sponsors, 1)[0] ?? null,
  }
}

export default function ComparisonSummary({ searches }) {
  const counts = useMemo(() => searches.map(s => groupCounts(s.stats.statusCounts)), [searches])
  const extra = useMemo(() => searches.map(summarizeSearch), [searches])

  return (
    <div className="card print-table p-4 sm:p-5">
      <h3 className="card-title mb-3.5">Summary comparison</h3>
      <div className="overflow-x-auto print:overflow-visible">
        <table className="w-full text-sm min-w-[480px]">
          <thead>
            <tr className="border-b border-slate-200/80">
              <th scope="col" className="text-left text-xs text-slate-500 font-semibold pb-2.5 pr-4 w-44">
                Metric
              </th>
              {searches.map(s => (
                <th key={s.id} scope="col" className="text-right text-xs font-semibold text-slate-800 pb-2.5 px-3 min-w-[140px]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: s.color }} aria-hidden="true" />
                    <span className="truncate max-w-[150px]" title={s.query}>{s.query}</span>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <tr>
              <th scope="row" className="py-2.5 pr-4 text-left text-xs text-slate-600 font-semibold">Total fetched</th>
              {counts.map((c, i) => (
                <td key={searches[i].id} className="py-2.5 px-3 text-right font-bold text-slate-900 tabular-nums">
                  <CountLink search={searches[i]} count={c.total} />
                </td>
              ))}
            </tr>
            {STATUS_GROUP_ORDER.map(key => {
              const g = STATUS_GROUP_CONFIG[key]
              return (
                <tr key={key}>
                  <th scope="row" className="py-2.5 pr-4 text-left font-normal">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${g.bg} ${g.border} ${g.text} border`}>
                      {g.label}
                    </span>
                  </th>
                  {counts.map((c, i) => (
                    <td key={searches[i].id} className="py-2.5 px-3 text-right tabular-nums">
                      <CountLink search={searches[i]} group={key} count={c[key]} className="font-semibold text-slate-800" />
                      <span className="ml-1.5 text-xs text-slate-500">{pct(c[key], c.total, 1)}</span>
                    </td>
                  ))}
                </tr>
              )
            })}
            {[
              ['Industry-sponsored', e => fmt(e.industry), e => pct(e.industry, e.n, 1)],
              ['Late-stage (Ph 3/4)', e => fmt(e.late), e => pct(e.late, e.n, 1)],
              ['Median enrollment', e => (e.med ? fmt(Math.round(e.med)) : '—'), () => ''],
              ['Countries', e => fmt(e.countries), () => ''],
            ].map(([label, main, sub]) => (
              <tr key={label}>
                <th scope="row" className="py-2.5 pr-4 text-left text-xs text-slate-600 font-medium">{label}</th>
                {extra.map((e, i) => (
                  <td key={searches[i].id} className="py-2.5 px-3 text-right tabular-nums">
                    <span className="font-semibold text-slate-800">{main(e)}</span>
                    {sub(e) && <span className="ml-1.5 text-xs text-slate-500">{sub(e)}</span>}
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <th scope="row" className="py-2.5 pr-4 text-left text-xs text-slate-600 font-medium">Top sponsor</th>
              {extra.map((e, i) => (
                <td key={searches[i].id} className="py-2.5 px-3 text-right text-xs text-slate-800" title={e.top?.[0]}>
                  <span className="block truncate max-w-[170px] ml-auto font-medium">{e.top ? e.top[0] : '—'}</span>
                  <span className="text-slate-500 tabular-nums">{e.top ? `${fmt(e.top[1])} trials` : ''}</span>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}
