import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { ChartEmpty, ChartTooltipBox } from './ChartPrimitives.jsx'
import { STATUS_CONFIG, STATUS_ORDER } from '../utils/constants.js'
import { fmt } from '../utils/format.js'
import { CHART_TOKENS } from '../utils/tokens.js'

function DonutTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload
  return (
    <ChartTooltipBox
      title={d.label}
      rows={[{ label: 'Trials', value: `${fmt(d.value)} (${d.pct}%)`, color: d.color }]}
    />
  )
}

/** Thick dark-obsidian donut ring with center total; sibling counts remain visible when filtering. */
export default function StatusDonutChart({ counts, selected = [], onToggle }) {
  const total = [...counts.values()].reduce((s, v) => s + v, 0)
  const data = STATUS_ORDER
    .map(k => ({
      key: k,
      label: STATUS_CONFIG[k]?.label ?? k,
      value: counts.get(k) ?? 0,
      color: STATUS_CONFIG[k]?.color ?? CHART_TOKENS.fallbackColor,
      pct: total > 0 ? (((counts.get(k) ?? 0) / total) * 100).toFixed(1) : '0.0',
    }))
    .filter(d => d.value > 0)

  const anySel = selected.length > 0
  const selectedTotal = anySel
    ? data.filter(d => selected.includes(d.key)).reduce((s, d) => s + d.value, 0)
    : total

  return (
    <div className="card card-pad h-full flex flex-col">
      <div>
        <h3 className="card-title">Recruitment Status</h3>
        <p className="card-sub">Click a slice or row to toggle multi-select filter</p>
      </div>
      {data.length === 0 ? (
        <div className="flex-1 flex items-center mt-4">
          <div className="w-full">
            <ChartEmpty message="No trials match the current filters." heightClass="h-48" />
          </div>
        </div>
      ) : (
        <>
          <div className="relative h-52 mt-3">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="label"
                  innerRadius="58%"
                  outerRadius="92%"
                  paddingAngle={2}
                  cornerRadius={4}
                  onClick={d => onToggle(d.payload.key)}
                  isAnimationActive={false}
                  cursor="pointer"
                >
                  {data.map(d => (
                    <Cell
                      key={d.key}
                      fill={d.color}
                      stroke="#101a29"
                      strokeWidth={2.5}
                      fillOpacity={anySel && !selected.includes(d.key) ? 0.24 : 1}
                    />
                  ))}
                </Pie>
                <Tooltip content={<DonutTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-[1.65rem] font-semibold tracking-[-0.02em] text-[#f3f7fc] tabular-nums leading-none">
                {fmt(selectedTotal)}
              </span>
              <span className="text-[11px] font-medium text-[#93a4bb] mt-1">
                {anySel ? `of ${fmt(total)} trials` : 'total trials'}
              </span>
            </div>
          </div>

          <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {data.map(d => {
              const isSel = selected.includes(d.key)
              const dimmed = anySel && !isSel
              return (
                <li key={d.key}>
                  <button
                    type="button"
                    aria-pressed={isSel}
                    onClick={() => onToggle(d.key)}
                    className={`w-full flex items-center gap-2 text-xs rounded-[9px] px-2.5 py-1.5 transition-all ${
                      isSel
                        ? 'bg-[#18283e] text-[#f3f7fc] font-semibold ring-1 ring-[#4be1d2]/60'
                        : 'hover:bg-[#172538] text-[#adbbce]'
                    } ${dimmed ? 'opacity-65 hover:opacity-100' : ''}`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: d.color }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 truncate text-left">{d.label}</span>
                    <span className="ml-auto tabular-nums font-semibold text-[#f3f7fc] pl-1">
                      {fmt(d.value)}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}
