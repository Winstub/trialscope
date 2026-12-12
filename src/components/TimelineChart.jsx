import { useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Cell } from 'recharts'
import { X } from 'lucide-react'
import { ChartEmpty, ChartLegend, ChartTooltipBox } from './ChartPrimitives.jsx'
import { STATUS_GROUP_CONFIG, STATUS_GROUP_ORDER } from '../utils/constants.js'
import { fmt, fmtCompact } from '../utils/format.js'
import { CHART_TOKENS } from '../utils/tokens.js'

const CURRENT_YEAR = new Date().getFullYear()

function TimelineTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const total = payload.reduce((s, p) => s + (p.value ?? 0), 0)
  const rows = [...payload].reverse().map(p => ({
    key: p.dataKey,
    label: STATUS_GROUP_CONFIG[p.dataKey]?.shortLabel ?? p.dataKey,
    value: fmt(p.value ?? 0),
    color: p.fill,
  }))
  return (
    <ChartTooltipBox
      title={`${label}${Number(label) > CURRENT_YEAR ? ' (planned)' : ''}`}
      rows={rows}
      footer={{ label: 'Total', value: fmt(total) }}
    />
  )
}

/** Trials started per calendar year; filter by year or year range. */
export default function TimelineChart({ timelineByYear, yearFrom, yearTo, availableYears, onSelectYear, onChangeBound, onClear }) {
  const noDate = timelineByYear.__no_date__
  const noDateTotal = noDate ? noDate.recruiting + noDate.active + noDate.no_longer : 0

  const data = useMemo(() => {
    const years = Object.keys(timelineByYear).filter(y => y !== '__no_date__').map(Number)
    if (!years.length) return []
    const min = Math.min(...years)
    const max = Math.max(...years)
    return Array.from({ length: max - min + 1 }, (_, i) => {
      const y = min + i
      return { year: String(y), recruiting: 0, active: 0, no_longer: 0, ...(timelineByYear[y] ?? {}) }
    })
  }, [timelineByYear])

  const isInRange = y => {
    const n = Number(y)
    return (yearFrom === null || n >= yearFrom) && (yearTo === null || n <= yearTo)
  }
  const anySel = yearFrom !== null || yearTo !== null

  const legendItems = STATUS_GROUP_ORDER.map(k => ({
    key: k,
    label: STATUS_GROUP_CONFIG[k].shortLabel,
    color: STATUS_GROUP_CONFIG[k].color,
  }))

  return (
    <div className="card p-5 h-full flex flex-col">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h3 className="card-title">Trials started per year</h3>
          <p className="card-sub">Select a bar or choose a year range</p>
        </div>
        {anySel && (
          <button
            type="button"
            onClick={onClear}
            className="no-print text-xs font-semibold text-brand-800 bg-brand-50 hover:bg-brand-100 border border-brand-200 rounded-full px-2.5 py-1 inline-flex items-center gap-1 transition-colors tabular-nums"
          >
            {yearFrom === yearTo ? yearFrom : `${yearFrom ?? '…'}–${yearTo ?? '…'}`}
            <X className="w-3 h-3" aria-hidden="true" />
            <span className="sr-only">Clear year filter</span>
          </button>
        )}
      </div>

      {(availableYears.length > 0 || anySel) && (
        <div className="no-print mt-3 flex flex-wrap gap-3" role="group" aria-label="Filter by start year">
          {[['yearFrom', 'From', yearFrom], ['yearTo', 'To', yearTo]].map(([key, label, value]) => (
            <label key={key} className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
              {label}
              <select
                value={value ?? ''}
                onChange={e => onChangeBound(key, e.target.value ? Number(e.target.value) : null)}
                className="rounded-md border border-slate-400 bg-white px-2 py-1.5 tabular-nums"
              >
                <option value="">Any year</option>
                {[...new Set([...availableYears, ...(value === null ? [] : [String(value)])])]
                  .sort((a, b) => Number(a) - Number(b))
                  .map(year => <option key={year} value={year}>{year}</option>)}
              </select>
            </label>
          ))}
        </div>
      )}

      {data.length === 0 ? (
        <div className="mt-3 flex-1 flex items-center">
          <div className="w-full"><ChartEmpty message="No start dates recorded for these trials." heightClass="h-56" /></div>
        </div>
      ) : (
        <div className="mt-3" role="group" aria-label={`Bar chart of trials started per year, ${data[0].year} to ${data[data.length - 1].year}`}>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart
              data={data}
              margin={{ top: 18, right: 8, bottom: 0, left: 0 }}
              barCategoryGap="14%"
              style={{ cursor: 'pointer' }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={CHART_TOKENS.grid} />
              <XAxis
                dataKey="year"
                tick={{ fontSize: 11, fill: CHART_TOKENS.axisText }}
                tickLine={false}
                axisLine={false}
                minTickGap={22}
              />
              <YAxis
                tick={{ fontSize: 11, fill: CHART_TOKENS.axisText }}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
                tickFormatter={v => (v >= 10000 ? fmtCompact(v) : fmt(v))}
                width={46}
              />
              <Tooltip content={<TimelineTooltip />} cursor={{ fill: CHART_TOKENS.cursorFill }} />
              {data.some(d => Number(d.year) === CURRENT_YEAR) && (
                <ReferenceLine
                  x={String(CURRENT_YEAR)}
                  stroke={CHART_TOKENS.refLine}
                  strokeDasharray="4 3"
                  label={{ value: 'now', position: 'top', fontSize: 10, fill: CHART_TOKENS.refLabel, fontWeight: 600 }}
                />
              )}
              {STATUS_GROUP_ORDER.map(k => {
                const color = STATUS_GROUP_CONFIG[k].color
                return (
                  <Bar key={k} dataKey={k} stackId="a" fill={color} onClick={row => onSelectYear(Number(row.year))} isAnimationActive={false}>
                    {data.map(d => (
                      <Cell key={d.year} fill={color} fillOpacity={anySel && !isInRange(d.year) ? 0.22 : 1} />
                    ))}
                  </Bar>
                )
              })}
            </BarChart>
          </ResponsiveContainer>
          <ChartLegend items={legendItems} shape="square" className="mt-2" />
        </div>
      )}

      {noDateTotal > 0 && (
        <p className="mt-2.5 text-[11px] text-slate-500 leading-relaxed tabular-nums">
          {fmt(noDateTotal)} trials have no recorded start date and are not plotted. Years after {CURRENT_YEAR} are planned starts.
        </p>
      )}
    </div>
  )
}
