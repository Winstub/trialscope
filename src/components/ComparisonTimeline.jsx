import { useId, useMemo, useState } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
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
        color: p.color,
      }))}
    />
  )
}

export default function ComparisonTimeline({ searches, groupFilter }) {
  const fromId = useId()
  const toId = useId()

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
      <div className="card p-5">
        <h3 className="card-title">Trial start date timeline</h3>
        <p className="card-sub mb-3">Studies started per year — one line per search</p>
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

  const legendItems = searches.map(s => ({ key: s.id, label: s.query, color: s.color }))

  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-start justify-between mb-4 flex-wrap gap-3">
        <div>
          <h3 className="card-title">Trial start date timeline</h3>
          <p className="card-sub">Studies started per year — one line per search</p>
        </div>
        <div className="no-print flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
            <label htmlFor={fromId} className="text-xs text-slate-600 font-medium whitespace-nowrap">From</label>
            <input
              id={fromId}
              type="number"
              value={fromYear}
              min={minYear}
              max={toYear}
              onChange={handleFrom}
              className="w-16 text-sm font-semibold text-slate-800 bg-transparent text-center tabular-nums rounded"
            />
            <span className="text-slate-400" aria-hidden="true">—</span>
            <label htmlFor={toId} className="text-xs text-slate-600 font-medium whitespace-nowrap">To</label>
            <input
              id={toId}
              type="number"
              value={toYear}
              min={fromYear}
              max={maxYear}
              onChange={handleTo}
              className="w-16 text-sm font-semibold text-slate-800 bg-transparent text-center tabular-nums rounded"
            />
          </div>
          {isFiltered && (
            <button
              type="button"
              onClick={reset}
              className="text-xs text-brand-700 hover:text-brand-800 font-semibold px-2.5 py-1.5 rounded-lg hover:bg-brand-50 transition-colors"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {chartData.length >= 1 ? (
        <>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart accessibilityLayer data={chartData} margin={{ top: 14, right: 16, bottom: 0, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={CHART_TOKENS.gridSubtle} />
              {currentYearVisible && (
                <ReferenceLine
                  x={String(CURRENT_YEAR)}
                  stroke={CHART_TOKENS.refLine}
                  strokeDasharray="4 3"
                  strokeWidth={1.5}
                  label={{ value: `${CURRENT_MONTH} mo`, position: 'insideTopRight', fontSize: 10, fill: CHART_TOKENS.refLabel, fontWeight: 600 }}
                />
              )}
              <XAxis
                dataKey="year"
                tick={{ fontSize: 11, fill: CHART_TOKENS.axisText }}
                tickLine={false}
                axisLine={false}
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
              {searches.map(s => (
                <Line
                  key={s.id}
                  type="monotone"
                  dataKey={s.id}
                  name={s.query}
                  stroke={s.color}
                  strokeWidth={2.25}
                  isAnimationActive={false}
                  dot={chartData.length <= 10 ? { r: 3, strokeWidth: 0, fill: s.color } : false}
                  activeDot={{ r: 4.5, strokeWidth: 0 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
          <ChartLegend items={legendItems} className="mt-3" />
        </>
      ) : (
        <ChartEmpty message={`No studies with start dates in ${fromYear}–${toYear}.`} heightClass="h-48" />
      )}

      {currentYearVisible && (
        <p className="mt-3 text-xs text-amber-900 bg-amber-50/80 border border-amber-200/80 rounded-lg px-3 py-2 flex items-start gap-2">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-700 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong>{CURRENT_YEAR}</strong> is partial — only {CURRENT_MONTH} of 12 months have elapsed.
          </span>
        </p>
      )}
    </div>
  )
}
