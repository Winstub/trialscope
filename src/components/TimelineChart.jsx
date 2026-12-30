import { useId, useMemo } from 'react'
import {
  AreaChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'
import { X } from 'lucide-react'
import { ChartEmpty, ChartLegend, ChartTooltipBox } from './ChartPrimitives.jsx'
import { STATUS_GROUP_CONFIG } from '../utils/constants.js'
import { fmt, fmtCompact } from '../utils/format.js'
import { CHART_TOKENS } from '../utils/tokens.js'

const CURRENT_YEAR = new Date().getFullYear()

function TimelineTooltip({ active, payload, label, hasBaseline }) {
  if (!active || !payload?.length) return null
  const row = payload[0]?.payload
  if (!row) return null
  const rows = [
    { key: 'total', label: 'Matching trials', value: fmt(row.total), color: CHART_TOKENS.primaryLine },
    { key: 'recruiting', label: STATUS_GROUP_CONFIG.recruiting.shortLabel, value: fmt(row.recruiting), color: STATUS_GROUP_CONFIG.recruiting.color },
    { key: 'active', label: STATUS_GROUP_CONFIG.active.shortLabel, value: fmt(row.active), color: STATUS_GROUP_CONFIG.active.color },
  ]
  if (hasBaseline && row.baseline !== undefined) {
    rows.push({
      key: 'baseline',
      label: 'All unfiltered trials',
      value: fmt(row.baseline),
      color: CHART_TOKENS.comparisonDashed,
    })
  }
  return (
    <ChartTooltipBox
      title={`${label}${Number(label) > CURRENT_YEAR ? ' (planned)' : ''}`}
      rows={rows}
      footer={{ label: 'Closed / completed', value: fmt(row.no_longer) }}
    />
  )
}

/** Smooth gradient area timeline with optional dashed unfiltered baseline; click a point or choose year range to filter. */
export default function TimelineChart({
  timelineByYear,
  unfilteredTimelineByYear = null,
  yearFrom,
  yearTo,
  availableYears,
  onSelectYear,
  onChangeBound,
  onClear,
}) {
  const gradId = useId().replace(/:/g, '')
  const noDate = timelineByYear.__no_date__
  const noDateTotal = noDate ? noDate.recruiting + noDate.active + noDate.no_longer : 0

  const hasBaseline = Boolean(unfilteredTimelineByYear && unfilteredTimelineByYear !== timelineByYear)

  const data = useMemo(() => {
    const yearSet = new Set(Object.keys(timelineByYear).filter(y => y !== '__no_date__').map(Number))
    if (hasBaseline) {
      Object.keys(unfilteredTimelineByYear).filter(y => y !== '__no_date__').forEach(y => yearSet.add(Number(y)))
    }
    const years = [...yearSet]
    if (!years.length) return []
    const min = Math.min(...years)
    const max = Math.max(...years)
    return Array.from({ length: max - min + 1 }, (_, i) => {
      const y = min + i
      const b = timelineByYear[y] ?? { recruiting: 0, active: 0, no_longer: 0 }
      const total = (b.recruiting ?? 0) + (b.active ?? 0) + (b.no_longer ?? 0)
      const baseBucket = hasBaseline ? unfilteredTimelineByYear[y] : null
      const baseline = baseBucket
        ? (baseBucket.recruiting ?? 0) + (baseBucket.active ?? 0) + (baseBucket.no_longer ?? 0)
        : undefined
      return {
        year: String(y),
        recruiting: b.recruiting ?? 0,
        active: b.active ?? 0,
        no_longer: b.no_longer ?? 0,
        total,
        ...(hasBaseline ? { baseline } : {}),
      }
    })
  }, [timelineByYear, unfilteredTimelineByYear, hasBaseline])

  const anySel = yearFrom !== null || yearTo !== null

  const legendItems = [
    { key: 'total', label: 'Trials started / year', color: CHART_TOKENS.primaryLine },
    hasBaseline
      ? { key: 'baseline', label: 'Unfiltered baseline', color: CHART_TOKENS.comparisonDashed, dashed: true }
      : { key: 'recruiting', label: 'Open to enrollment', color: CHART_TOKENS.comparisonDashed, dashed: true },
  ]

  function handleChartClick(state) {
    const label = state?.activeLabel
    if (label && /^\d{4}$/.test(String(label))) {
      onSelectYear(Number(label))
    }
  }

  return (
    <div className="card card-pad h-full flex flex-col">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h3 className="card-title">Trial Start Timeline</h3>
          <p className="card-sub">Click any year on the curve or choose bounds to cross-filter</p>
        </div>

        <div className="no-print flex items-center gap-2 flex-wrap">
          {(availableYears.length > 0 || anySel) && (
            <div className="flex items-center gap-2" role="group" aria-label="Filter by start year">
              {[['yearFrom', 'From', yearFrom], ['yearTo', 'To', yearTo]].map(([key, label, value]) => (
                <label key={key} className="flex items-center gap-1.5 text-xs font-medium text-[#93a4bb]">
                  <span>{label}</span>
                  <select
                    value={value ?? ''}
                    onChange={e => onChangeBound(key, e.target.value ? Number(e.target.value) : null)}
                    className="ctrl-input !h-[34px] px-2.5 text-xs tabular-nums cursor-pointer"
                  >
                    <option value="" className="bg-[#101a29]">Any</option>
                    {[...new Set([...availableYears, ...(value === null ? [] : [String(value)])])]
                      .sort((a, b) => Number(a) - Number(b))
                      .map(year => (
                        <option key={year} value={year} className="bg-[#101a29]">
                          {year}
                        </option>
                      ))}
                  </select>
                </label>
              ))}
            </div>
          )}
          {anySel && (
            <button
              type="button"
              onClick={onClear}
              className="pill-badge pill-cyan cursor-pointer hover:bg-[#4be1d2]/25 transition-colors tabular-nums"
            >
              {yearFrom === yearTo ? yearFrom : `${yearFrom ?? '…'}–${yearTo ?? '…'}`}
              <X className="w-3 h-3" aria-hidden="true" />
              <span className="sr-only">Clear year filter</span>
            </button>
          )}
        </div>
      </div>

      {data.length === 0 ? (
        <div className="mt-4 flex-1 flex items-center">
          <div className="w-full">
            <ChartEmpty message="No start dates recorded for these trials." heightClass="h-60" />
          </div>
        </div>
      ) : (
        <div
          className="mt-4 flex-1 flex flex-col justify-between"
          role="group"
          aria-label={`Area chart of trials started per year, ${data[0].year} to ${data[data.length - 1].year}`}
        >
          <ResponsiveContainer width="100%" height={268}>
            <AreaChart
              data={data}
              onClick={handleChartClick}
              margin={{ top: 18, right: 12, bottom: 2, left: 0 }}
              style={{ cursor: 'pointer' }}
            >
              <defs>
                <linearGradient id={`tl-grad-${gradId}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CHART_TOKENS.primaryLine} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={CHART_TOKENS.primaryLine} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_TOKENS.grid} />
              <XAxis
                dataKey="year"
                tick={{ fontSize: 11, fill: CHART_TOKENS.axisText }}
                tickLine={false}
                axisLine={{ stroke: '#1d2a3a' }}
                minTickGap={24}
              />
              <YAxis
                tick={{ fontSize: 11, fill: CHART_TOKENS.axisText }}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
                tickFormatter={v => (v >= 10000 ? fmtCompact(v) : fmt(v))}
                width={46}
              />
              <Tooltip
                content={<TimelineTooltip hasBaseline={hasBaseline} />}
                cursor={{ stroke: '#4be1d2', strokeOpacity: 0.4, strokeDasharray: '3 3' }}
              />
              {data.some(d => Number(d.year) === CURRENT_YEAR) && (
                <ReferenceLine
                  x={String(CURRENT_YEAR)}
                  stroke={CHART_TOKENS.refLine}
                  strokeDasharray="4 4"
                  label={{
                    value: String(CURRENT_YEAR),
                    position: 'top',
                    fontSize: 10,
                    fill: CHART_TOKENS.refLabel,
                    fontWeight: 600,
                  }}
                />
              )}
              {hasBaseline ? (
                <Line
                  type="monotone"
                  dataKey="baseline"
                  stroke={CHART_TOKENS.comparisonDashed}
                  strokeWidth={1.8}
                  strokeDasharray="5 5"
                  dot={false}
                  isAnimationActive={false}
                />
              ) : (
                <Line
                  type="monotone"
                  dataKey="recruiting"
                  stroke={CHART_TOKENS.comparisonDashed}
                  strokeWidth={1.8}
                  strokeDasharray="5 5"
                  dot={false}
                  isAnimationActive={false}
                />
              )}
              <Area
                type="monotone"
                dataKey="total"
                stroke={CHART_TOKENS.primaryLine}
                strokeWidth={2.9}
                fill={`url(#tl-grad-${gradId})`}
                dot={data.length <= 16 ? { r: 3, fill: '#070e18', stroke: CHART_TOKENS.primaryLine, strokeWidth: 2 } : false}
                activeDot={{ r: 5.5, fill: '#4be1d2', stroke: '#070e18', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
          <div className="mt-3 flex items-center justify-between flex-wrap gap-2">
            <ChartLegend items={legendItems} />
            {noDateTotal > 0 && (
              <span className="text-[11px] text-[#93a4bb] tabular-nums">
                {fmt(noDateTotal)} without start date omitted
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
