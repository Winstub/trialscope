import { useState } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import {
  CategoryYAxisTick,
  ChartEmpty,
  ChartTooltipBox,
  CollapsibleChartCard,
} from './ChartPrimitives.jsx'
import useIsNarrow from '../hooks/useIsNarrow.js'
import {
  STATUS_GROUP_CONFIG,
  STATUS_GROUP_ORDER,
  UNKNOWN_KEYS,
  sortDimensionRows,
} from '../utils/constants.js'
import { fmt, fmtCompact } from '../utils/format.js'
import { CHART_TOKENS } from '../utils/tokens.js'

function DimensionTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const shown = payload.reduce((s, p) => s + (p.value ?? 0), 0)
  return (
    <ChartTooltipBox
      title={label}
      rows={payload.map(p => ({
        key: p.dataKey,
        label: p.name,
        value: fmt(p.value ?? 0),
        color: p.fill,
      }))}
      footer={payload.length > 1 ? { label: 'Shown subtotal', value: fmt(shown) } : undefined}
    />
  )
}

export default function GroupedDimensionChart({
  byGroup,
  config,
  selected = [],
  onToggle,
  defaultExpanded = false,
  defaultGroups = ['recruiting', 'no_longer'],
}) {
  const [activeGroups, setActiveGroups] = useState(() => new Set(defaultGroups))
  const narrow = useIsNarrow()

  if (!byGroup) return null

  function toggleGroup(key) {
    setActiveGroups(prev => {
      const next = new Set(prev)
      if (next.has(key) && next.size > 1) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const rawRows = Object.entries(byGroup)
    .map(([key, g]) => ({
      key,
      label:      config.labels?.[key] ?? key,
      color:      config.colors?.[key] ?? CHART_TOKENS.fallbackColor,
      recruiting: g.recruiting ?? 0,
      active:     g.active ?? 0,
      no_longer:  g.no_longer ?? 0,
      total:      (g.recruiting ?? 0) + (g.active ?? 0) + (g.no_longer ?? 0),
      isUnknown:  UNKNOWN_KEYS.has(key),
    }))
    .filter(d => d.total > 0)

  const data = sortDimensionRows(rawRows, config.order, 'total')

  const grandTotal = data.reduce((s, d) => s + d.total, 0)
  const specifiedTotal = data.filter(d => !d.isUnknown).reduce((s, d) => s + d.total, 0)
  const topLabel = data.find(d => !d.isUnknown)
  const chartHeight = Math.max(140, data.length * 38 + 24)
  const anySel = selected.length > 0

  const summary = topLabel ? (
    <span className="text-xs text-[#93a4bb] hidden md:inline-flex items-center gap-1.5">
      <span>Top:</span>
      <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: topLabel.color }} aria-hidden="true" />
      <span className="font-semibold text-[#f3f7fc]">{topLabel.label}</span>
      <span className="tabular-nums text-[#93a4bb]">({fmt(topLabel.total)})</span>
    </span>
  ) : null

  const badge = anySel ? (
    <span className="pill-badge pill-cyan text-[10px] tabular-nums">{selected.length} filtered</span>
  ) : null

  return (
    <CollapsibleChartCard
      title={config.title}
      subtitle={`${config.description}${onToggle ? ' · click any bar or pill to cross-filter' : ''}`}
      summary={summary}
      badge={badge}
      meta={`${data.length} ${data.length === 1 ? 'category' : 'categories'}`}
      defaultExpanded={defaultExpanded}
    >
      {data.length === 0 ? (
        <div className="pt-3">
          <ChartEmpty message="No data available for the active filters." heightClass="h-32" />
        </div>
      ) : (
        <div className="pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Status groups to plot">
              {STATUS_GROUP_ORDER.map(key => {
                const { label, color } = STATUS_GROUP_CONFIG[key]
                const isActive = activeGroups.has(key)
                const cnt = data.filter(d => !d.isUnknown).reduce((s, d) => s + (d[key] ?? 0), 0)
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleGroup(key)}
                    aria-pressed={isActive}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                      isActive
                        ? 'bg-[#1a2b42] border-[#4be1d2]/60 text-[#f3f7fc]'
                        : 'bg-[#0e1826] border-[#223043] text-[#93a4bb] hover:text-[#f3f7fc] hover:border-[#344966]'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full flex-shrink-0"
                      style={{ backgroundColor: color }}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                    <span className="ml-0.5 tabular-nums text-[#adbbce]">{fmt(cnt)}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Clickable category filter pills for rapid keyboard & touch cross-filtering */}
          {onToggle && (
            <div className="flex flex-wrap gap-1.5 mb-4" role="group" aria-label={`Filter by ${config.title}`}>
              {data.slice(0, 12).map(row => {
                const isSel = selected.includes(row.key)
                return (
                  <button
                    key={row.key}
                    type="button"
                    onClick={() => onToggle(row.key)}
                    aria-pressed={isSel}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] text-[11px] font-medium border transition-all tabular-nums ${
                      isSel
                        ? 'bg-[#4be1d2]/15 border-[#4be1d2]/70 text-[#4be1d2]'
                        : 'bg-[#111d2def] border-[#223043] text-[#adbbce] hover:border-[#3d526e] hover:text-[#f3f7fc]'
                    }`}
                  >
                    <span>{row.label}</span>
                    <span className="text-[#93a4bb]">{fmt(row.total)}</span>
                  </button>
                )
              })}
            </div>
          )}

          <ResponsiveContainer width="100%" height={chartHeight}>
            <BarChart
              data={data}
              accessibilityLayer
              layout="vertical"
              barCategoryGap="28%"
              barGap={3}
              margin={{ left: 0, right: 16, top: 4, bottom: 4 }}
              style={onToggle ? { cursor: 'pointer' } : undefined}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={CHART_TOKENS.gridSubtle} />
              <XAxis
                type="number"
                tick={{ fontSize: 11, fill: CHART_TOKENS.axisText }}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
                tickFormatter={v => (v >= 10000 ? fmtCompact(v) : fmt(v))}
              />
              <YAxis
                type="category"
                dataKey="label"
                tick={props => (
                  <CategoryYAxisTick
                    {...props}
                    data={data}
                    maxChars={narrow ? 15 : 26}
                    selectedKeys={selected}
                  />
                )}
                tickLine={false}
                axisLine={false}
                width={narrow ? 108 : 172}
              />
              <Tooltip content={<DimensionTooltip />} cursor={{ fill: CHART_TOKENS.cursorLight }} />
              {STATUS_GROUP_ORDER.map(key =>
                activeGroups.has(key) ? (
                  <Bar
                    isAnimationActive={false}
                    key={key}
                    dataKey={key}
                    name={STATUS_GROUP_CONFIG[key].label}
                    fill={STATUS_GROUP_CONFIG[key].color}
                    radius={[0, 6, 6, 0]}
                    maxBarSize={16}
                    onClick={row => onToggle?.(row.key)}
                  >
                    {data.map(row => (
                      <Cell
                        key={row.key}
                        fill={STATUS_GROUP_CONFIG[key].color}
                        fillOpacity={anySel && !selected.includes(row.key) ? 0.28 : 1}
                      />
                    ))}
                  </Bar>
                ) : null,
              )}
            </BarChart>
          </ResponsiveContainer>

          {config.unknownKey && grandTotal > specifiedTotal && (
            <p className="text-xs text-[#93a4bb] mt-2.5 leading-relaxed tabular-nums">
              * {fmt(grandTotal - specifiedTotal)} studies had no extractable data — shown as “{config.unknownKey}” above.
            </p>
          )}
        </div>
      )}
    </CollapsibleChartCard>
  )
}
