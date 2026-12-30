import { useId, useMemo } from 'react'
import { Area, AreaChart, ResponsiveContainer, Tooltip } from 'recharts'
import { FlaskConical, PlayCircle, Rocket, Users, ExternalLink, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { ctgovUrl, ctgovTitle } from '../utils/ctgov.js'
import { computeKpiMetrics } from '../utils/kpi.js'
import { fmt, fmtCompact, pct } from '../utils/format.js'
import { KPI_ACCENTS, OPEN_STATUSES } from '../utils/tokens.js'

function SparkTooltip({ active, payload, unit }) {
  if (!active || !payload?.length) return null
  const pt = payload[0]?.payload
  if (!pt) return null
  return (
    <div className="rounded-lg bg-[#172538fa] border border-[#223043] px-2 py-1 text-[11px] text-[#f3f7fc] shadow-md tabular-nums">
      <span className="text-[#93a4bb] mr-1.5">{pt.year}</span>
      <span className="font-semibold">{unit === 'compact' ? fmtCompact(payload[0].value) : fmt(payload[0].value)}</span>
    </div>
  )
}

function DeltaChip({ delta, fallback }) {
  if (!delta) {
    return fallback ? (
      <span className="pill-badge pill-neutral text-[11px] tabular-nums">{fallback}</span>
    ) : null
  }
  const tone =
    delta.direction === 'up'
      ? 'pill-green'
      : delta.direction === 'down'
        ? 'pill-red'
        : 'pill-neutral'
  const Icon =
    delta.direction === 'up'
      ? TrendingUp
      : delta.direction === 'down'
        ? TrendingDown
        : Minus
  return (
    <span className={`pill-badge ${tone} text-[11px] tabular-nums`}>
      <Icon className="w-3 h-3" aria-hidden="true" />
      {delta.label}
    </span>
  )
}

function KpiCard({
  icon: Icon,
  accentKey = 'cyan',
  label,
  value,
  sub,
  delta,
  deltaFallback,
  sparkData,
  sparkKey,
  sparkUnit = 'count',
  onClick,
  active,
  title,
  ext,
  count,
}) {
  const accent = KPI_ACCENTS[accentKey] ?? KPI_ACCENTS.cyan
  const gradId = useId().replace(/:/g, '')
  const extTitle = ext ? ctgovTitle(count, ext) : undefined

  const content = (
    <div className="relative flex flex-col justify-between h-full">
      {/* Subtle corner radial glow */}
      <div
        className="pointer-events-none absolute -top-10 -right-10 w-36 h-36 rounded-full blur-2xl opacity-75"
        style={{ background: `radial-gradient(circle, ${accent.glow}, transparent 72%)` }}
        aria-hidden="true"
      />

      {/* Top row: label + glowing thin-outlined icon */}
      <div className="relative flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="text-xs font-medium uppercase tracking-[0.06em] text-[#93a4bb] block truncate">
            {label}
          </span>
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {ext && !onClick && (
            <ExternalLink
              className="w-3.5 h-3.5 text-[#93a4bb] group-hover:text-[#4be1d2] transition-colors"
              aria-hidden="true"
            />
          )}
          <span
            className="w-9 h-9 rounded-[11px] flex items-center justify-center flex-shrink-0"
            style={{
              backgroundColor: accent.iconBg,
              border: `1px solid ${accent.iconRing}`,
              boxShadow: `0 0 16px ${accent.glow}`,
              color: accent.iconText,
            }}
            aria-hidden="true"
          >
            <Icon className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </span>
        </div>
      </div>

      {/* Hero value + trend chip */}
      <div className="relative mt-3.5">
        <p className="kpi-value">{value}</p>
        <div className="mt-2.5 flex items-center gap-2 flex-wrap">
          <DeltaChip delta={delta} fallback={deltaFallback} />
          <span className="text-xs text-[#adbbce] leading-snug truncate">{sub}</span>
        </div>
      </div>

      {/* Yearly sparkline */}
      <div className="relative mt-4 h-[46px] w-full" aria-hidden="true">
        {sparkData.length >= 2 ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={sparkData} margin={{ top: 4, right: 2, left: 2, bottom: 0 }}>
              <defs>
                <linearGradient id={`spark-${gradId}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={accent.sparkStroke} stopOpacity={0.34} />
                  <stop offset="100%" stopColor={accent.sparkStroke} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Tooltip content={<SparkTooltip unit={sparkUnit} />} cursor={{ stroke: '#2b394c', strokeDasharray: '2 2' }} />
              <Area
                type="monotone"
                dataKey={sparkKey}
                stroke={accent.sparkStroke}
                strokeWidth={2.2}
                fill={`url(#spark-${gradId})`}
                dot={false}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-end">
            <div className="w-full h-[2px] rounded-full bg-[#1d2a3a]" />
          </div>
        )}
      </div>
    </div>
  )

  const shellCls = `card card-interactive relative overflow-hidden p-5 sm:p-6 text-left block w-full h-full ${
    active ? 'ring-2 ring-[#4be1d2] border-[#4be1d2]/60' : ''
  }`

  const topAccentBar = (
    <span
      className="absolute top-0 left-0 right-0 h-[2px]"
      style={{
        background: `linear-gradient(90deg, ${accent.bar}, ${accent.bar}88 65%, transparent)`,
        boxShadow: `0 0 12px ${accent.glow}`,
      }}
      aria-hidden="true"
    />
  )

  if (ext && !onClick) {
    return (
      <a
        href={ext.url}
        target="_blank"
        rel="noopener noreferrer"
        title={extTitle}
        aria-label={`${label}: ${value}. ${extTitle}`}
        className={`${shellCls} group cursor-pointer`}
      >
        {topAccentBar}
        {content}
      </a>
    )
  }

  if (!onClick) {
    return (
      <div className={shellCls} title={title}>
        {topAccentBar}
        {content}
      </div>
    )
  }

  return (
    <div className="relative h-full">
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        title={title}
        className={`${shellCls} cursor-pointer`}
      >
        {topAccentBar}
        {content}
      </button>
      {ext && (
        <a
          href={ext.url}
          target="_blank"
          rel="noopener noreferrer"
          title={extTitle}
          aria-label={extTitle}
          onClick={e => e.stopPropagation()}
          className="absolute top-4 right-14 p-1.5 rounded-lg text-[#93a4bb] hover:text-[#4be1d2] hover:bg-[#182638] transition-colors z-10"
        >
          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
        </a>
      )}
    </div>
  )
}

export default function KpiStrip({ records, unfilteredTotal, filters, onFilter, query, field, siteQuery }) {
  const k = useMemo(() => computeKpiMetrics(records), [records])

  const openActive =
    filters.status.length === OPEN_STATUSES.length &&
    OPEN_STATUSES.every(s => filters.status.includes(s))
  const lateActive =
    filters.phase.length === 2 &&
    filters.phase.includes('PHASE3') &&
    filters.phase.includes('PHASE4')

  const openStatuses = filters.status.length
    ? OPEN_STATUSES.filter(s => filters.status.includes(s))
    : OPEN_STATUSES
  const base = { query, field, siteQuery }
  const linkAll  = ctgovUrl({ ...base, filters })
  const linkOpen = ctgovUrl({ ...base, filters: { ...filters, status: [] }, statuses: openStatuses })
  const linkLate = ctgovUrl({ ...base, filters: { ...filters, phase: ['PHASE3', 'PHASE4'] }, statuses: filters.status })

  return (
    <section aria-label="Executive key performance indicators" className="kpi-grid">
      <KpiCard
        icon={FlaskConical}
        accentKey="cyan"
        label="Total Trials"
        value={fmt(k.total)}
        delta={k.deltas.total}
        deltaFallback={`${fmt(k.countries)} countries`}
        sub={
          k.total !== unfilteredTotal
            ? `of ${fmt(unfilteredTotal)} total · ${fmt(k.sponsors)} sponsors`
            : `${fmt(k.countries)} countries · ${fmt(k.sponsors)} sponsors`
        }
        sparkData={k.sparkline}
        sparkKey="total"
        ext={linkAll}
        count={k.total}
      />

      <KpiCard
        icon={PlayCircle}
        accentKey="green"
        label="Open to Enrollment"
        value={fmt(k.open)}
        delta={k.deltas.open}
        deltaFallback={`${pct(k.open, k.total)} share`}
        sub={`${pct(k.open, k.total)} of filtered studies`}
        sparkData={k.sparkline}
        sparkKey="open"
        onClick={() => onFilter('status', openActive ? [] : OPEN_STATUSES)}
        active={openActive}
        title="Click to filter to recruiting, not-yet-recruiting, and enrolling-by-invitation trials"
        ext={linkOpen}
        count={k.open}
      />

      <KpiCard
        icon={Rocket}
        accentKey="violet"
        label="Late-Stage (Ph 3 / 4)"
        value={fmt(k.late)}
        delta={k.deltas.late}
        deltaFallback={`${pct(k.late, k.total)} share`}
        sub={`${pct(k.late, k.total)} late-stage · ${pct(k.industry, k.total)} industry`}
        sparkData={k.sparkline}
        sparkKey="late"
        onClick={() => onFilter('phase', lateActive ? [] : ['PHASE3', 'PHASE4'])}
        active={lateActive}
        title="Click to filter to Phase 3 and Phase 4 studies"
        ext={linkLate}
        count={k.late}
      />

      <KpiCard
        icon={Users}
        accentKey="amber"
        label="Total Enrollment"
        value={fmtCompact(k.enrollSum)}
        delta={k.deltas.enrollment}
        deltaFallback={k.medEnroll ? `Median ${fmt(Math.round(k.medEnroll))}` : 'No enrollment'}
        sub={
          k.medEnroll
            ? `median ${fmt(Math.round(k.medEnroll))}/trial${k.outliers ? ` · ${k.outliers} outlier${k.outliers > 1 ? 's' : ''} excl.` : ''}`
            : 'no enrollment reported'
        }
        sparkData={k.sparkline}
        sparkKey="enrollment"
        sparkUnit="compact"
        title={`Actual + planned participants across reporting trials.${k.outliers ? ` Excludes ${k.outliers} implausible placeholder value(s).` : ''}`}
      />
    </section>
  )
}
