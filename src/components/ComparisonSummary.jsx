import { useMemo } from 'react'
import { ExternalLink } from 'lucide-react'
import { median, topN, validEnrollment } from '../utils/filters.js'
import { ctgovUrl, ctgovTitle } from '../utils/ctgov.js'
import { OPEN_STATUSES, STATUS_GROUP_CONFIG, STATUS_GROUP_ORDER } from '../utils/constants.js'
import { fmt, fmtCompact, pct } from '../utils/format.js'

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
      className={`group relative inline-flex items-center gap-1 cursor-pointer hover:text-[#4be1d2] hover:underline underline-offset-2 ${className}`}
    >
      {fmt(count)}
      <ExternalLink
        className="w-3 h-3 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity"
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
  let enrollSum = 0
  const enrollments = []
  for (const r of search.records) {
    if (r.sponsorClass === 'INDUSTRY') industry++
    if (r.phases.includes('PHASE3') || r.phases.includes('PHASE4')) late++
    sponsors.set(r.sponsor, (sponsors.get(r.sponsor) ?? 0) + 1)
    r.countries.forEach(c => countries.add(c))
    const ev = validEnrollment(r.enrollment)
    if (ev) {
      enrollSum += ev
      enrollments.push(ev)
    }
  }
  return {
    n,
    industry,
    late,
    enrollSum,
    countries: countries.size,
    med: median(enrollments),
    top: topN(sponsors, 1)[0] ?? null,
  }
}

export default function ComparisonSummary({ searches }) {
  const counts = useMemo(() => searches.map(s => groupCounts(s.stats.statusCounts)), [searches])
  const extra = useMemo(() => searches.map(summarizeSearch), [searches])

  return (
    <div className="space-y-5">
      {/* Side-by-side KPI Comparison Cards */}
      <div className="kpi-grid">
        {searches.map((s, i) => {
          const c = counts[i]
          const e = extra[i]
          return (
            <div key={s.id} className="card card-interactive card-pad relative overflow-hidden">
              <span
                className="absolute top-0 left-0 right-0 h-[2px]"
                style={{ backgroundColor: s.color }}
                aria-hidden="true"
              />
              <div className="flex items-center gap-2 mb-3">
                <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: s.color }} aria-hidden="true" />
                <span className="text-xs font-semibold uppercase tracking-wider text-[#adbbce] truncate" title={s.query}>
                  {s.query}
                </span>
              </div>
              <p className="kpi-value">{fmt(c.total)}</p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs tabular-nums">
                <div className="rounded-[9px] bg-[#0b1320] border border-[#1d2a3a] px-2.5 py-1.5">
                  <span className="text-[10px] text-[#93a4bb] block">Recruiting</span>
                  <span className="font-semibold text-[#51dbad]">
                    {fmt(c.recruiting)} ({pct(c.recruiting, c.total)})
                  </span>
                </div>
                <div className="rounded-[9px] bg-[#0b1320] border border-[#1d2a3a] px-2.5 py-1.5">
                  <span className="text-[10px] text-[#93a4bb] block">Phase 3/4</span>
                  <span className="font-semibold text-[#aa90ff]">
                    {fmt(e.late)} ({pct(e.late, e.n)})
                  </span>
                </div>
                <div className="rounded-[9px] bg-[#0b1320] border border-[#1d2a3a] px-2.5 py-1.5">
                  <span className="text-[10px] text-[#93a4bb] block">Enrollment</span>
                  <span className="font-semibold text-[#ffc17a]">{fmtCompact(e.enrollSum)}</span>
                </div>
                <div className="rounded-[9px] bg-[#0b1320] border border-[#1d2a3a] px-2.5 py-1.5">
                  <span className="text-[10px] text-[#93a4bb] block">Countries</span>
                  <span className="font-semibold text-[#66acff]">{fmt(e.countries)}</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Detailed Summary Comparison Table */}
      <div className="card print-table overflow-hidden">
        <div className="px-6 py-4 border-b border-[#1d2a3a]">
          <h3 className="card-title">Side-by-Side Metric Matrix</h3>
          <p className="card-sub">Click any trial count to open the corresponding query on ClinicalTrials.gov</p>
        </div>
        <div className="overflow-x-auto print:overflow-visible">
          <table className="obs-table min-w-[520px]">
            <thead>
              <tr>
                <th scope="col" className="text-left w-52">Metric</th>
                {searches.map(s => (
                  <th key={s.id} scope="col" className="text-right min-w-[145px]">
                    <span className="inline-flex items-center gap-1.5 text-[#f3f7fc]">
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: s.color }} aria-hidden="true" />
                      <span className="truncate max-w-[160px]" title={s.query}>{s.query}</span>
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-semibold text-[#f3f7fc]">Total trials fetched</td>
                {counts.map((c, i) => (
                  <td key={searches[i].id} className="text-right font-bold text-[#f3f7fc] tabular-nums">
                    <CountLink search={searches[i]} count={c.total} />
                  </td>
                ))}
              </tr>
              {STATUS_GROUP_ORDER.map(key => {
                const g = STATUS_GROUP_CONFIG[key]
                return (
                  <tr key={key}>
                    <td>
                      <span className={`pill-badge ${g.badgeCls}`}>{g.label}</span>
                    </td>
                    {counts.map((c, i) => (
                      <td key={searches[i].id} className="text-right tabular-nums">
                        <CountLink search={searches[i]} group={key} count={c[key]} className="font-semibold text-[#f3f7fc]" />
                        <span className="ml-1.5 text-xs text-[#93a4bb]">{pct(c[key], c.total, 1)}</span>
                      </td>
                    ))}
                  </tr>
                )
              })}
              {[
                ['Industry-sponsored', e => fmt(e.industry), e => pct(e.industry, e.n, 1)],
                ['Late-stage (Ph 3/4)', e => fmt(e.late), e => pct(e.late, e.n, 1)],
                ['Total enrollment', e => fmtCompact(e.enrollSum), () => ''],
                ['Median enrollment', e => (e.med ? fmt(Math.round(e.med)) : '—'), () => ''],
                ['Countries active', e => fmt(e.countries), () => ''],
              ].map(([label, main, sub]) => (
                <tr key={label}>
                  <td className="text-[#adbbce] font-medium">{label}</td>
                  {extra.map((e, i) => (
                    <td key={searches[i].id} className="text-right tabular-nums">
                      <span className="font-semibold text-[#f3f7fc]">{main(e)}</span>
                      {sub(e) && <span className="ml-1.5 text-xs text-[#93a4bb]">{sub(e)}</span>}
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <td className="text-[#adbbce] font-medium">Top sponsor</td>
                {extra.map((e, i) => (
                  <td key={searches[i].id} className="text-right text-xs text-[#f3f7fc]" title={e.top?.[0]}>
                    <span className="block truncate max-w-[180px] ml-auto font-semibold">{e.top ? e.top[0] : '—'}</span>
                    <span className="text-[#93a4bb] tabular-nums">{e.top ? `${fmt(e.top[1])} trials` : ''}</span>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
