import { useId, useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { axisLabel } from '../utils/format.js'
import { CHART_TOKENS } from '../utils/tokens.js'

/** Consistent tooltip card shared across Recharts views. */
export function ChartTooltipBox({ title, rows, footer }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-lg px-3.5 py-2.5 text-xs min-w-[190px] max-w-[280px]">
      {title && <p className="font-semibold text-slate-900 mb-1.5 leading-snug">{title}</p>}
      <div className="space-y-1">
        {rows.map((r, idx) => (
          <div key={r.key ?? idx} className="flex items-center justify-between gap-5">
            <span className="flex items-center gap-1.5 text-slate-700 min-w-0">
              {r.color && (
                <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: r.color }} aria-hidden="true" />
              )}
              <span className="truncate">{r.label}</span>
            </span>
            <span className="font-semibold text-slate-900 tabular-nums flex-shrink-0">{r.value}</span>
          </div>
        ))}
      </div>
      {footer && (
        <div className="flex items-center justify-between gap-5 mt-2 pt-1.5 border-t border-slate-100">
          <span className="text-slate-600 font-medium">{footer.label}</span>
          <span className="font-bold text-slate-900 tabular-nums">{footer.value}</span>
        </div>
      )}
    </div>
  )
}

/** Inline legend strip for bars/lines. */
export function ChartLegend({ items, shape = 'dot', className = '' }) {
  const markerCls = shape === 'square' ? 'w-2.5 h-2.5 rounded-sm' : 'w-2.5 h-2.5 rounded-full'
  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 ${className}`}>
      {items.map(item => (
        <span key={item.key ?? item.label} className="inline-flex items-center gap-1.5 text-xs text-slate-600">
          <span className={`${markerCls} flex-shrink-0`} style={{ backgroundColor: item.color }} aria-hidden="true" />
          <span className="truncate max-w-[200px]">{item.label}</span>
        </span>
      ))}
    </div>
  )
}

/** Shared empty-data placeholder rendered inside chart containers. */
export function ChartEmpty({ message = 'No data available for this selection.', heightClass = 'h-48' }) {
  return (
    <div className={`${heightClass} flex items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60 px-4 text-center text-sm text-slate-500`}>
      {message}
    </div>
  )
}

/** Accordion card shell shared by dimension charts and the phase-status matrix. */
export function CollapsibleChartCard({
  title,
  subtitle,
  summary,
  meta,
  defaultExpanded = false,
  children,
}) {
  const [expanded, setExpanded] = useState(defaultExpanded)
  const contentId = useId()
  return (
    <div className={`card overflow-hidden ${expanded ? '' : 'no-print'}`}>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={expanded ? contentId : undefined}
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 text-left hover:bg-slate-50/80 transition-colors focus-visible:ring-inset"
      >
        <div className="min-w-0">
          <span className="card-title">{title}</span>
          {subtitle && <span className="ml-2 text-xs text-slate-500 hidden sm:inline">{subtitle}</span>}
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          {!expanded && summary}
          {meta && <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap">{meta}</span>}
          {expanded
            ? <ChevronUp className="w-4 h-4 text-slate-500" aria-hidden="true" />
            : <ChevronDown className="w-4 h-4 text-slate-500" aria-hidden="true" />}
        </div>
      </button>
      {expanded && <div id={contentId} className="px-4 sm:px-5 pb-5 pt-1 border-t border-slate-100/80">{children}</div>}
    </div>
  )
}

/** Reusable Y-axis category tick for horizontal Recharts bar charts. */
export function CategoryYAxisTick({ x, y, payload, data, maxChars }) {
  const row = data.find(r => r.label === payload.value)
  return (
    <text
      x={x - 8}
      y={y}
      dy={4}
      textAnchor="end"
      fontSize={11}
      fontWeight={500}
      fill={row?.isUnknown ? CHART_TOKENS.axisMuted : CHART_TOKENS.axisText}
    >
      <title>{payload.value}</title>
      {axisLabel(payload.value, maxChars)}
    </text>
  )
}
