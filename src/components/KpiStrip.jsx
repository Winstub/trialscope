import { useMemo } from 'react'
import { FlaskConical, PlayCircle, Rocket, Building2, Users, Globe2, ExternalLink } from 'lucide-react'
import { ctgovUrl, ctgovTitle } from '../utils/ctgov.js'
import { median, validEnrollment, isEnrollmentOutlier } from '../utils/filters.js'
import { fmt, fmtCompact, pct } from '../utils/format.js'
import { KPI_TONES, OPEN_STATUSES } from '../utils/tokens.js'

function Kpi({ icon: Icon, label, value, sub, tone = 'slate', onClick, active, title, ext, count }) {
  const body = (
    <>
      <div className={`flex items-start gap-1.5 text-xs font-medium text-slate-600 ${ext ? 'pr-3' : ''}`}>
        <span className={`w-5 h-5 rounded-lg flex items-center justify-center flex-shrink-0 ${KPI_TONES[tone]}`} aria-hidden="true">
          <Icon className="w-3.5 h-3.5" />
        </span>
        <span className="min-w-0 leading-snug [overflow-wrap:anywhere]">{label}</span>
      </div>
      <p className="mt-2.5 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 tabular-nums leading-none">
        {value}
      </p>
      <p className="mt-1.5 text-xs text-slate-500 leading-snug">{sub}</p>
    </>
  )

  const extTitle = ext ? ctgovTitle(count, ext) : undefined
  const extIcon = <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
  const base = 'card p-3 sm:p-4 text-left block w-full h-full'

  if (ext && !onClick) {
    return (
      <a
        href={ext.url}
        target="_blank"
        rel="noopener noreferrer"
        title={extTitle}
        aria-label={`${label}: ${value}. ${extTitle}`}
        className={`${base} card-interactive group relative cursor-pointer`}
      >
        {body}
        <span
          className="absolute top-3 right-2.5 text-slate-600 group-hover:text-brand-700 transition-colors"
          aria-hidden="true"
        >
          {extIcon}
        </span>
      </a>
    )
  }

  const interactiveCls = onClick
    ? `card-interactive cursor-pointer ${active ? 'ring-2 ring-brand-700 border-brand-700 bg-brand-50/30' : ''}`
    : ''

  if (!onClick) return <div className={base} title={title}>{body}</div>

  return (
    <div className="relative h-full">
      <button type="button" onClick={onClick} aria-pressed={active} title={title} className={`${base} ${interactiveCls}`}>
        {body}
      </button>
      {ext && (
        <a
          href={ext.url}
          target="_blank"
          rel="noopener noreferrer"
          title={extTitle}
          aria-label={extTitle}
          className="absolute top-1.5 right-1 p-1.5 rounded-lg text-slate-600 hover:text-brand-700 hover:bg-brand-50 focus-visible:text-brand-700 transition-colors"
        >
          {extIcon}
        </a>
      )}
    </div>
  )
}

export default function KpiStrip({ records, unfilteredTotal, filters, onFilter, query, field, siteQuery }) {
  const k = useMemo(() => {
    const n = records.length
    let open = 0, late = 0, industry = 0, enrollSum = 0, outliers = 0
    const countries = new Set(), sponsors = new Set(), enr = []
    for (const r of records) {
      if (OPEN_STATUSES.includes(r.status)) open++
      if (r.phases.includes('PHASE3') || r.phases.includes('PHASE4')) late++
      if (r.sponsorClass === 'INDUSTRY') industry++
      if (isEnrollmentOutlier(r.enrollment)) outliers++
      const ev = validEnrollment(r.enrollment)
      if (ev) { enrollSum += ev; enr.push(ev) }
      r.countries.forEach(c => countries.add(c))
      sponsors.add(r.sponsor)
    }
    return {
      n, open, late, industry, enrollSum, outliers,
      medEnroll: median(enr),
      countries: countries.size,
      sponsors: sponsors.size,
    }
  }, [records])

  const openActive = filters.status.length === OPEN_STATUSES.length && OPEN_STATUSES.every(s => filters.status.includes(s))
  const industryActive = filters.cls.length === 1 && filters.cls[0] === 'INDUSTRY'
  const lateActive = filters.phase.length === 2 && filters.phase.includes('PHASE3') && filters.phase.includes('PHASE4')

  const openStatuses = filters.status.length ? OPEN_STATUSES.filter(s => filters.status.includes(s)) : OPEN_STATUSES
  const base = { query, field, siteQuery }
  const linkAll  = ctgovUrl({ ...base, filters })
  const linkOpen = ctgovUrl({ ...base, filters: { ...filters, status: [] }, statuses: openStatuses })
  const linkLate = ctgovUrl({ ...base, filters: { ...filters, phase: ['PHASE3', 'PHASE4'] }, statuses: filters.status })

  return (
    <section aria-label="Key metrics" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      <Kpi
        icon={FlaskConical}
        tone="slate"
        label="Trials"
        value={fmt(k.n)}
        sub={k.n !== unfilteredTotal ? `of ${fmt(unfilteredTotal)} in this search` : 'matching this search'}
        ext={linkAll}
        count={k.n}
      />
      <Kpi
        icon={PlayCircle}
        tone="green"
        label="Open to enrollment"
        value={fmt(k.open)}
        sub={`${pct(k.open, k.n)} of trials`}
        onClick={() => onFilter('status', openActive ? [] : OPEN_STATUSES)}
        active={openActive}
        title="Filter to trials that are not yet recruiting, recruiting or enrolling by invitation"
        ext={linkOpen}
        count={k.open}
      />
      <Kpi
        icon={Rocket}
        tone="violet"
        label="Late-stage (Ph 3/4)"
        value={fmt(k.late)}
        sub={`${pct(k.late, k.n)} of trials`}
        onClick={() => onFilter('phase', lateActive ? [] : ['PHASE3', 'PHASE4'])}
        active={lateActive}
        ext={linkLate}
        count={k.late}
      />
      <Kpi
        icon={Building2}
        tone="blue"
        label="Industry-sponsored"
        value={pct(k.industry, k.n)}
        sub={`${fmt(k.industry)} industry · ${fmt(k.n - k.industry)} academic & other`}
        onClick={() => onFilter('cls', industryActive ? [] : ['INDUSTRY'])}
        active={industryActive}
      />
      <Kpi
        icon={Users}
        tone="amber"
        label="Total enrollment"
        value={fmtCompact(k.enrollSum)}
        sub={`${k.medEnroll ? `median ${fmt(Math.round(k.medEnroll))} per trial` : 'no enrollment data'}${k.outliers ? ` · ${fmt(k.outliers)} outlier${k.outliers > 1 ? 's' : ''} excluded` : ''}`}
        title={`Sum of actual + planned participants across trials reporting enrollment.${k.outliers ? ` Excludes ${k.outliers} trial(s) with implausible values (10M or more, or placeholders like 99,999,999).` : ''}`}
      />
      <Kpi
        icon={Globe2}
        tone="teal"
        label="Reach"
        value={`${fmt(k.countries)} countries`}
        sub={`${fmt(k.sponsors)} distinct sponsors`}
      />
    </section>
  )
}
