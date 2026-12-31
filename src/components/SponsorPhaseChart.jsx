import { useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { CategoryYAxisTick, ChartEmpty, ChartLegend, ChartTooltipBox } from './ChartPrimitives.jsx'
import useIsNarrow from '../hooks/useIsNarrow.js'
import { PHASE_CONFIG, PHASE_ORDER } from '../utils/constants.js'
import { fmt, fmtCompact } from '../utils/format.js'
import { CHART_TOKENS } from '../utils/tokens.js'

function SponsorPhaseTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const nonZero = payload.filter(p => (p.value ?? 0) > 0)
  const total = nonZero.reduce((s, p) => s + (p.value ?? 0), 0)
  return (
    <ChartTooltipBox
      title={label}
      rows={nonZero.map(p => ({
        key: p.dataKey,
        label: PHASE_CONFIG[p.dataKey]?.label ?? p.name,
        value: fmt(p.value),
        color: p.fill,
      }))}
      footer={{ label: 'Phase mentions', value: fmt(total) }}
    />
  )
}

/**
 * Competitive Landscape: Top sponsors stacked across clinical development phases.
 * Click any sponsor row/bar to filter by that sponsor.
 */
export default function SponsorPhaseChart({
  records,
  selectedSponsors = [],
  onToggleSponsor,
  topLimit = 10,
  title = 'Sponsor-by-Phase Competitive Landscape',
  subtitle = 'Top lead sponsors segmented across clinical development phases · click a bar to filter',
}) {
  const narrow = useIsNarrow()

  const { data, activePhases } = useMemo(() => {
    const sponsorMap = new Map()
    const seenPhases = new Set()

    for (const r of records) {
      let row = sponsorMap.get(r.sponsor)
      if (!row) {
        row = { key: r.sponsor, label: r.sponsor, totalTrials: 0 }
        for (const p of PHASE_ORDER) row[p] = 0
        sponsorMap.set(r.sponsor, row)
      }
      row.totalTrials++
      for (const p of r.phases) {
        const phaseKey = PHASE_CONFIG[p] ? p : 'NA'
        row[phaseKey] = (row[phaseKey] ?? 0) + 1
        seenPhases.add(phaseKey)
      }
    }

    const sorted = [...sponsorMap.values()]
      .sort((a, b) => b.totalTrials - a.totalTrials || a.label.localeCompare(b.label))
      .slice(0, topLimit)

    const phases = PHASE_ORDER.filter(p => seenPhases.has(p))
    return { data: sorted, activePhases: phases }
  }, [records, topLimit])

  const chartHeight = Math.max(210, data.length * 34 + 28)
  const legendItems = activePhases.map(p => ({
    key: p,
    label: PHASE_CONFIG[p].shortLabel,
    color: PHASE_CONFIG[p].color,
  }))

  return (
    <div className="card card-pad h-full flex flex-col">
      <div className="flex items-start justify-between gap-3 flex-wrap mb-3">
        <div>
          <h3 className="card-title">{title}</h3>
          <p className="card-sub">{subtitle}</p>
        </div>
        {data.length > 0 && (
          <span className="pill-badge pill-neutral tabular-nums">Top {data.length} sponsors</span>
        )}
      </div>

      {data.length === 0 ? (
        <div className="flex-1 flex items-center">
          <div className="w-full">
            <ChartEmpty message="No sponsor data available for the active filters." heightClass="h-52" />
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col justify-between">
          <ResponsiveContainer width="100%" height={chartHeight}>
            <BarChart
              data={data}
              layout="vertical"
              barCategoryGap="24%"
              margin={{ top: 4, right: 16, left: 0, bottom: 4 }}
              style={onToggleSponsor ? { cursor: 'pointer' } : undefined}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={CHART_TOKENS.grid} />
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
                    maxChars={narrow ? 16 : 26}
                    selectedKeys={selectedSponsors}
                  />
                )}
                tickLine={false}
                axisLine={false}
                width={narrow ? 116 : 184}
              />
              <Tooltip content={<SponsorPhaseTooltip />} cursor={{ fill: CHART_TOKENS.cursorFill }} />
              {activePhases.map((phase, idx) => (
                <Bar
                  key={phase}
                  dataKey={phase}
                  stackId="phase"
                  name={PHASE_CONFIG[phase].label}
                  fill={PHASE_CONFIG[phase].color}
                  radius={idx === activePhases.length - 1 ? [0, 6, 6, 0] : [0, 0, 0, 0]}
                  maxBarSize={18}
                  isAnimationActive={false}
                  onClick={row => onToggleSponsor?.(row.key)}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
          <ChartLegend items={legendItems} shape="square" className="mt-3" />
        </div>
      )}
    </div>
  )
}
