import { useId, useMemo, useState } from 'react'
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts'
import { AlertTriangle } from 'lucide-react'
import { ChartEmpty, ChartLegend, ChartTooltipBox } from './ChartPrimitives.jsx'
import { GROUP_FILTER_KEYS } from '../utils/constants.js'
import { fmt, fmtCompact } from '../utils/format.js'
import { CHART_TOKENS } from '../utils/tokens.js'

const CURRENT_YEAR = new Date().getFullYear()
const CURRENT_MONTH = new Date().getMonth() + 1

function ComparisonTimelineTooltip({ active, payload, label, searchById }) {
  if (!active || !payload?.length) return null
  return (
    <ChartTooltipBox
      title={label}
      rows={payload.map(p => ({
        key: p.dataKey,
        label: searchById.get(p.dataKey)?.query ?? p.name,
        value: fmt(p.value ?? 0),
        color: p.stroke ?? p.color,
      }))}
    />
  )
}

export default function ComparisonTimeline({ searches, groupFilter }) {
  const fromId = useId()
  const toId = useId()
  const gradId = useId().replace(/:/g, '')

  const allYearsSet = useMemo(() => {
    const s = new Set()
    searches.forEach(({ stats }) => {
      Object.keys(stats.timelineByYear)
        .filter(y => y !== '__no_date__')
        .forEach(y => s.add(y))
    })
    return [...s].sort()
  }, [searches])

  const minYear = parseInt(allYearsSet[0] ?? CURRENT_YEAR, 10)
  const maxYear = parseInt(allYearsSet[allYearsSet.length - 1] ?? CURRENT_YEAR, 10)

  const [fromYear, setFromYear] = useState(minYear)
  const [toYear, setToYear] = useState(maxYear)

  const searchById = useMemo(() => new Map(searches.map(s => [s.id, s])), [searches])

  if (allYearsSet.length < 2) {
    return (
      <div className="card card-pad">
        <h3 className="card-title">Overlaid Trial Start Timeline</h3>
        <p className="card-sub mb-3">Studies started per year — primary gradient curve with dashed comparison series</p>
        <ChartEmpty message="Not enough dated studies across searches to plot a timeline." heightClass="h-44" />
      </div>
    )
  }

  function handleFrom(e) {
    const v = parseInt(e.target.value, 10)
    if (Number.isNaN(v)) return
    setFromYear(v)
    if (v > toYear) setToYear(v)
  }

  function handleTo(e) {
    const v = parseInt(e.target.value, 10)
    if (Number.isNaN(v)) return
    setToYear(v)
    if (v < fromYear) setFromYear(v)
  }

  function reset() {
    setFromYear(minYear)
    setToYear(maxYear)
  }

  const isFiltered = fromYear !== minYear || toYear !== maxYear
  const currentYearVisible = CURRENT_YEAR >= fromYear && CURRENT_YEAR <= toYear
  const gKeys = GROUP_FILTER_KEYS[groupFilter] ?? GROUP_FILTER_KEYS.all

  const filteredYears = allYearsSet.filter(y => {
    const n = parseInt(y, 10)
    return n >= fromYear && n <= toYear
  })

  const chartData = filteredYears.map(year => {
    const row = { year }
    searches.forEach(s => {
      const bucket = s.stats.timelineByYear[year] ?? {}
      row[s.id] = gKeys.reduce((sum, k) => sum + (bucket[k] ?? 0), 0)
    })
    return row
  })

  const legendItems = searches.map((s, idx) => ({
    key: s.id,
    label: s.query,
    color: idx === 0 ? CHART_TOKENS.primaryLine : idx === 1 ? CHART_TOKENS.comparisonDashed : s.color,
    dashed: idx > 0,
  }))

  return (
    <div className="card card-pad">
      <div className="flex items-start justify-between mb-4 flex-wrap gap-3">
        <div>
          <h3 className="card-title">Overlaid Trial Start Timeline</h3>
          <p className="card-sub">Primary search plotted with gradient area fill; comparison searches in dashed lines</p>
        </div>
        <div className="no-print flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 bg-[#111d2def] border border-[#2b394c] rounded-[10px] px-3 h-[38px]">
            <label htmlFor={fromId} className="text-xs text-[#93a4bb] font-medium whitespace-nowrap">From</label>
            <input
              id={fromId}
              type="number"
              value={fromYear}
              min={minYear}
              max={toYear}
              onChange={handleFrom}
              className="w-16 text-xs font-semibold text-[#f3f7fc] bg-transparent text-center tabular-nums focus:outline-none"
            />
            <span className="text-[#51647d]" aria-hidden="true">—</span>
            <label htmlFor={toId} className="text-xs text-[#93a4bb] font-medium whitespace-nowrap">To</label>
            <input
              id={toId}
              type="number"
              value={toYear}
              min={fromYear}
              max={maxYear}
              onChange={handleTo}
              className="w-16 text-xs font-semibold text-[#f3f7fc] bg-transparent text-center tabular-nums focus:outline-none"
            />
          </div>
          {isFiltered && (
            <button type="button" onClick={reset} className="btn-secondary btn-compact text-[#4be1d2]">
              Reset
            </button>
          )}
        </div>
      </div>

      {chartData.length >= 1 ? (
        <>
          <ResponsiveContainer width="100%" height={295}>
            <ComposedChart accessibilityLayer data={chartData} margin={{ top: 16, right: 16, bottom: 2, left: 0 }}>
              <defs>
                <linearGradient id={`cmp-grad-${gradId}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CHART_TOKENS.primaryLine} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={CHART_TOKENS.primaryLine} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_TOKENS.grid} />
              {currentYearVisible && (
                <ReferenceLine
                  x={String(CURRENT_YEAR)}
                  stroke={CHART_TOKENS.refLine}
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                  label={{
                    value: `${CURRENT_MONTH} mo`,
                    position: 'insideTopRight',
                    fontSize: 10,
                    fill: CHART_TOKENS.refLabel,
                    fontWeight: 600,
                  }}
                />
              )}
              <XAxis
                dataKey="year"
                tick={{ fontSize: 11, fill: CHART_TOKENS.axisText }}
                tickLine={false}
                axisLine={{ stroke: '#1d2a3a' }}
                minTickGap={22}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={{ fontSize: 11, fill: CHART_TOKENS.axisText }}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
                width={46}
                tickFormatter={v => (v >= 10000 ? fmtCompact(v) : fmt(v))}
              />
              <Tooltip content={<ComparisonTimelineTooltip searchById={searchById} />} />
              {searches.map((s, idx) =>
                idx === 0 ? (
                  <Area
                    key={s.id}
                    type="monotone"
                    dataKey={s.id}
                    name={s.query}
                    stroke={CHART_TOKENS.primaryLine}
                    strokeWidth={2.9}
                    fill={`url(#cmp-grad-${gradId})`}
                    isAnimationActive={false}
                    dot={chartData.length <= 12 ? { r: 3, fill: '#070e18', stroke: CHART_TOKENS.primaryLine, strokeWidth: 2 } : false}
                    activeDot={{ r: 5, fill: '#4be1d2', stroke: '#070e18', strokeWidth: 2 }}
                  />
                ) : (
                  <Line
                    key={s.id}
                    type="monotone"
                    dataKey={s.id}
                    name={s.query}
                    stroke={idx === 1 ? CHART_TOKENS.comparisonDashed : s.color}
                    strokeWidth={2.2}
                    strokeDasharray="6 4"
                    isAnimationActive={false}
                    dot={false}
                    activeDot={{ r: 4.5, strokeWidth: 0 }}
                  />
                ),
              )}
            </ComposedChart>
          </ResponsiveContainer>
          <ChartLegend items={legendItems} className="mt-3.5" />
        </>
      ) : (
        <ChartEmpty message={`No studies with start dates in ${fromYear}–${toYear}.`} heightClass="h-48" />
      )}

      {currentYearVisible && (
        <p className="mt-4 text-xs text-[#ffc17a] bg-[#ffc17a]/10 border border-[#ffc17a]/25 rounded-[10px] px-3.5 py-2.5 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong>{CURRENT_YEAR}</strong> is partial — {CURRENT_MONTH} of 12 months elapsed.
          </span>
        </p>
      )}
    </div>
  )
}
