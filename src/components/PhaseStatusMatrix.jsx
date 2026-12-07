import { ChartEmpty, CollapsibleChartCard } from './ChartPrimitives.jsx'
import { PHASE_CONFIG, PHASE_ORDER, STATUS_CONFIG, STATUS_ORDER } from '../utils/constants.js'
import { fmt } from '../utils/format.js'
import { heatCellStyle } from '../utils/tokens.js'

/** Phase × status heat-map. Cells are buttons: click filters the table to that phase + status. */
export default function PhaseStatusMatrix({
  phaseStatusMatrix,
  selectedPhases = [],
  selectedStatuses = [],
  onCellClick,
}) {
  const phases = PHASE_ORDER.filter(p => Object.keys(phaseStatusMatrix[p] ?? {}).length > 0)
  const statuses = STATUS_ORDER.filter(s => phases.some(p => (phaseStatusMatrix[p]?.[s] ?? 0) > 0))
  const maxVal = Math.max(1, ...phases.flatMap(p => statuses.map(s => phaseStatusMatrix[p]?.[s] ?? 0)))
  const rowTotal = p => statuses.reduce((s, st) => s + (phaseStatusMatrix[p]?.[st] ?? 0), 0)

  return (
    <CollapsibleChartCard
      title="Phase × status matrix"
      subtitle="Click a cell to filter · multi-phase trials count in each phase"
      defaultExpanded
    >
      {phases.length === 0 ? (
        <div className="pt-3"><ChartEmpty message="No trials match the current filters." heightClass="h-32" /></div>
      ) : (
        <div className="overflow-x-auto print:overflow-visible pt-2 -mx-1 px-1">
          <table className="phase-matrix w-full text-xs border-separate print:table-fixed" style={{ borderSpacing: 3 }}>
            <thead>
              <tr>
                <th scope="col" className="w-24 text-left text-slate-500 font-medium pb-1.5">
                  <span className="sr-only">Phase</span>
                </th>
                {statuses.map(s => (
                  <th scope="col" key={s} className="text-center font-medium pb-1.5 min-w-[78px]">
                    <span
                      className="inline-block px-2 py-0.5 rounded text-[11px] font-semibold text-slate-800 bg-slate-100 border-b-2 whitespace-nowrap"
                      style={{ borderColor: STATUS_CONFIG[s]?.color }}
                    >
                      {STATUS_CONFIG[s]?.label ?? s}
                    </span>
                  </th>
                ))}
                <th scope="col" className="text-center font-semibold pb-1.5 min-w-[64px] text-slate-600">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {phases.map(phase => {
                const phaseColor = PHASE_CONFIG[phase]?.color ?? '#64748b'
                return (
                  <tr key={phase}>
                    <th scope="row" className="pr-2 py-0.5 text-left">
                      <span
                        className="inline-flex items-center font-semibold text-[11px] px-2 py-1 rounded-md whitespace-nowrap text-slate-800"
                        style={{
                          backgroundColor: `${phaseColor}14`,
                          boxShadow: `inset 2.5px 0 0 ${phaseColor}`,
                        }}
                      >
                        {PHASE_CONFIG[phase]?.shortLabel ?? phase}
                      </span>
                    </th>
                    {statuses.map(s => {
                      const val = phaseStatusMatrix[phase]?.[s] ?? 0
                      const { bg, text } = heatCellStyle(val, maxVal)
                      const sel = selectedPhases.includes(phase) && selectedStatuses.includes(s)
                      return (
                        <td key={s} className="p-0">
                          <button
                            type="button"
                            disabled={val === 0}
                            onClick={() => onCellClick(phase, s)}
                            aria-pressed={sel}
                            aria-label={`${PHASE_CONFIG[phase]?.label ?? phase}, ${STATUS_CONFIG[s]?.label ?? s}: ${fmt(val)} trials`}
                            className={`w-full rounded-md py-1.5 px-1.5 font-medium tabular-nums transition ${
                              val > 0 ? 'hover:brightness-95 cursor-pointer' : 'cursor-default'
                            } ${sel ? 'ring-2 ring-slate-900 ring-offset-1' : ''}`}
                            style={{ backgroundColor: bg, color: text }}
                          >
                            {val > 0 ? fmt(val) : '—'}
                          </button>
                        </td>
                      )
                    })}
                    <td className="text-center rounded-md py-1.5 px-1.5 bg-slate-100 text-slate-800 font-semibold tabular-nums">
                      {fmt(rowTotal(phase))}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </CollapsibleChartCard>
  )
}
