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

/** counts: Map(status → n) for the active filtered view. */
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

  return (
    <div className="card p-5 h-full flex flex-col">
      <div>
        <h3 className="card-title">Recruitment status</h3>
        <p className="card-sub">Click a slice or status to filter</p>
      </div>
      {data.length === 0 ? (
        <div className="flex-1 flex items-center mt-3">
          <div className="w-full"><ChartEmpty message="No trials match the current filters." heightClass="h-44" /></div>
        </div>
      ) : (
        <>
          <div className="relative h-44 mt-3">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="label"
                  innerRadius="64%"
                  outerRadius="94%"
                  paddingAngle={1.5}
                  onClick={d => onToggle(d.payload.key)}
                  isAnimationActive={false}
                  cursor="pointer"
                >
                  {data.map(d => (
                    <Cell
                      key={d.key}
                      fill={d.color}
                      stroke="#ffffff"
                      strokeWidth={2}
                      fillOpacity={anySel && !selected.includes(d.key) ? 0.25 : 1}
                    />
                  ))}
                </Pie>
                <Tooltip content={<DonutTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">{fmt(total)}</span>
              <span className="text-[11px] font-medium text-slate-500">trials</span>
            </div>
          </div>
          <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-2.5 gap-y-0.5">
            {data.map(d => {
              const isSel = selected.includes(d.key)
              return (
                <li key={d.key}>
                  <button
                    type="button"
                    aria-pressed={isSel}
                    onClick={() => onToggle(d.key)}
                    className={`w-full flex items-center gap-1.5 text-xs rounded-lg px-2 py-1 transition-colors ${
                      isSel
                        ? 'bg-brand-50 text-slate-900 font-semibold ring-1 ring-brand-200'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: d.color }} aria-hidden="true" />
                    <span className="min-w-0 text-left">{d.label}</span>
                    <span className="ml-auto tabular-nums font-medium text-slate-700 pl-1">{fmt(d.value)}</span>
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
