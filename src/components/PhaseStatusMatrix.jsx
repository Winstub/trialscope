import { ChartEmpty, CollapsibleChartCard } from './ChartPrimitives.jsx'
import { PHASE_CONFIG, PHASE_ORDER, STATUS_CONFIG, STATUS_ORDER } from '../utils/constants.js'
import { fmt } from '../utils/format.js'
import { heatCellStyle } from '../utils/tokens.js'

/** Phase × status obsidian heat-map. Cells are buttons: click filters the dashboard to that phase + status. */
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
      title="Phase × Status Matrix"
      subtitle="Click any cell to isolate that phase and recruitment status"
      meta={`${phases.length} phases × ${statuses.length} statuses`}
      defaultExpanded
    >
      {phases.length === 0 ? (
        <div className="pt-3">
          <ChartEmpty message="No trials match the current filters." heightClass="h-32" />
        </div>
      ) : (
        <div className="overflow-x-auto print:overflow-visible pt-2 -mx-1 px-1">
          <table className="phase-matrix w-full text-xs border-separate print:table-fixed" style={{ borderSpacing: 4 }}>
            <thead>
              <tr>
                <th scope="col" className="w-28 text-left text-[#93a4bb] font-semibold pb-2 uppercase tracking-wider text-[10px]">
                  Phase
                </th>
                {statuses.map(s => (
                  <th scope="col" key={s} className="text-center font-medium pb-2 min-w-[82px]">
                    <span
                      className="inline-block px-2 py-1 rounded-[7px] text-[11px] font-semibold text-[#f3f7fc] bg-[#162336] border-b-2 whitespace-nowrap"
                      style={{ borderColor: STATUS_CONFIG[s]?.color }}
                    >
                      {STATUS_CONFIG[s]?.label ?? s}
                    </span>
                  </th>
                ))}
                <th scope="col" className="text-center font-semibold pb-2 min-w-[68px] text-[#93a4bb] uppercase tracking-wider text-[10px]">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {phases.map(phase => {
                const phaseColor = PHASE_CONFIG[phase]?.color ?? '#93a4bb'
                return (
                  <tr key={phase}>
                    <th scope="row" className="pr-2 py-0.5 text-left">
                      <span
                        className="inline-flex items-center font-semibold text-[11px] px-2.5 py-1.5 rounded-[8px] whitespace-nowrap text-[#f3f7fc]"
                        style={{
                          backgroundColor: `${phaseColor}1a`,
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
                            className={`w-full rounded-[8px] py-2 px-1.5 font-semibold tabular-nums transition-all ${
                              val > 0 ? 'hover:brightness-115 cursor-pointer' : 'cursor-default'
                            } ${sel ? 'ring-2 ring-[#4be1d2] ring-offset-1 ring-offset-[#101a29]' : ''}`}
                            style={{ backgroundColor: bg, color: text }}
                          >
                            {val > 0 ? fmt(val) : '—'}
                          </button>
                        </td>
                      )
                    })}
                    <td className="text-center rounded-[8px] py-2 px-2 bg-[#162437] text-[#f3f7fc] font-semibold tabular-nums">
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
