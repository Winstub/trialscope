import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import {
  CategoryYAxisTick,
  ChartEmpty,
  ChartLegend,
  ChartTooltipBox,
  CollapsibleChartCard,
} from './ChartPrimitives.jsx'
import useIsNarrow from '../hooks/useIsNarrow.js'
import { statusGroup } from '../utils/api.js'
import { GROUP_FILTER_KEYS, UNKNOWN_KEYS, sortDimensionRows } from '../utils/constants.js'
import { fmt, fmtCompact } from '../utils/format.js'
import { CHART_TOKENS } from '../utils/tokens.js'

function ComparisonTooltip({ active, payload, label, normalize }) {
  if (!active || !payload?.length) return null
  return (
    <ChartTooltipBox
      title={label}
      rows={payload.map(p => ({
        key: p.dataKey,
        label: p.name,
        value: normalize ? `${(p.value ?? 0).toFixed(1)}%` : fmt(p.value ?? 0),
        color: p.fill,
      }))}
    />
  )
}

function getVal(byGroup, catKey, groupFilter, normalize, total) {
  if (!byGroup?.[catKey]) return 0
  const g = byGroup[catKey]
  const keys = GROUP_FILTER_KEYS[groupFilter] ?? GROUP_FILTER_KEYS.all
  const raw = keys.reduce((s, k) => s + (g[k] ?? 0), 0)
  if (!normalize || !total) return raw
  return total > 0 ? (raw / total) * 100 : 0
}

/** Number of trials (not category mentions) in the selected recruitment group — the % denominator. */
function getTotal(stats, groupFilter) {
  const keys = GROUP_FILTER_KEYS[groupFilter] ?? GROUP_FILTER_KEYS.all
  return Object.entries(stats.statusCounts)
    .filter(([status]) => keys.includes(statusGroup(status)))
    .reduce((sum, [, n]) => sum + n, 0)
}

export default function ComparisonDimensionChart({
  searches,
  config,
  dimKey,
  groupFilter,
  normalize,
  defaultExpanded = false,
}) {
  const narrow = useIsNarrow()

  const allKeys = [...new Set(searches.flatMap(s => Object.keys(s.stats.dimByGroup?.[dimKey] ?? {})))]

  const totalsById = new Map(searches.map(s => [s.id, normalize ? getTotal(s.stats, groupFilter) : 0]))

  const rawRows = allKeys
    .map(key => {
      const label = config.labels?.[key] ?? key
      const isUnknown = UNKNOWN_KEYS.has(key)
      const row = { key, label, isUnknown }
      let sum = 0
      for (const s of searches) {
        const v = getVal(s.stats.dimByGroup?.[dimKey], key, groupFilter, normalize, totalsById.get(s.id))
        row[s.id] = v
        sum += v
      }
      row._total = sum
      return row
    })
    .filter(d => d._total > 0)

  const data = sortDimensionRows(rawRows, config.order, '_total')
  const topLabel = data.find(d => !d.isUnknown)
  const chartHeight = Math.max(120, data.length * Math.max(26, 22 * searches.length) + 24)

  const summary = topLabel ? (
    <span className="text-xs text-slate-500 hidden md:inline">
      Top: <span className="font-semibold text-slate-800">{topLabel.label}</span>
    </span>
  ) : null

  const legendItems = searches.map(s => ({ key: s.id, label: s.query, color: s.color }))

  return (
    <CollapsibleChartCard
      title={config.title}
      subtitle={config.description}
      summary={summary}
      meta={`${data.length} ${data.length === 1 ? 'category' : 'categories'}`}
      defaultExpanded={defaultExpanded}
    >
      {data.length === 0 ? (
        <div className="pt-3"><ChartEmpty message="No studies in this status group have data for this dimension." heightClass="h-32" /></div>
      ) : (
        <div className="pt-3">
          <ResponsiveContainer width="100%" height={chartHeight}>
            <BarChart
              data={data}
              accessibilityLayer
              layout="vertical"
              barCategoryGap="28%"
              barGap={2}
              margin={{ left: 0, right: 16, top: 4, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={CHART_TOKENS.gridSubtle} />
              <XAxis
                type="number"
                tick={{ fontSize: 11, fill: CHART_TOKENS.axisText }}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
                tickFormatter={v => (normalize ? `${v.toFixed(0)}%` : v >= 10000 ? fmtCompact(v) : fmt(v))}
                domain={normalize ? [0, 100] : [0, 'auto']}
              />
              <YAxis
                type="category"
                dataKey="label"
                tick={props => <CategoryYAxisTick {...props} data={data} maxChars={narrow ? 15 : 26} />}
                tickLine={false}
                axisLine={false}
                width={narrow ? 104 : 164}
              />
              <Tooltip content={<ComparisonTooltip normalize={normalize} />} cursor={{ fill: CHART_TOKENS.cursorLight }} />
              {searches.map(s => (
                <Bar
                  isAnimationActive={false}
                  key={s.id}
                  dataKey={s.id}
                  name={s.query}
                  fill={s.color}
                  radius={[0, 4, 4, 0]}
                  maxBarSize={16}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
          <ChartLegend items={legendItems} className="mt-2.5" />
        </div>
      )}
    </CollapsibleChartCard>
  )
}
