import { useId, useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { axisLabel } from '../utils/format.js'
import { CHART_TOKENS } from '../utils/tokens.js'

/** Consistent dark obsidian tooltip card shared across Recharts views. */
export function ChartTooltipBox({ title, rows, footer }) {
  return (
    <div
      className="rounded-[12px] px-3.5 py-2.5 text-xs min-w-[196px] max-w-[300px] shadow-card-hover backdrop-blur-md"
      style={{
        backgroundColor: CHART_TOKENS.tooltipBg,
        border: `1px solid ${CHART_TOKENS.tooltipBorder}`,
      }}
    >
      {title && <p className="font-semibold text-[#f3f7fc] mb-1.5 leading-snug">{title}</p>}
      <div className="space-y-1.5">
        {rows.map((r, idx) => (
          <div key={r.key ?? idx} className="flex items-center justify-between gap-5">
            <span className="flex items-center gap-1.5 text-[#adbbce] min-w-0">
              {r.color && (
                <span
                  className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ backgroundColor: r.color }}
                  aria-hidden="true"
                />
              )}
              <span className="truncate">{r.label}</span>
            </span>
            <span className="font-semibold text-[#f3f7fc] tabular-nums flex-shrink-0">{r.value}</span>
          </div>
        ))}
      </div>
      {footer && (
        <div className="flex items-center justify-between gap-5 mt-2 pt-2 border-t border-[#223043]">
          <span className="text-[#93a4bb] font-medium">{footer.label}</span>
          <span className="font-bold text-[#4be1d2] tabular-nums">{footer.value}</span>
        </div>
      )}
    </div>
  )
}

/** Inline legend strip for bars/lines. */
export function ChartLegend({ items, shape = 'dot', className = '' }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 ${className}`}>
      {items.map(item => (
        <span key={item.key ?? item.label} className="inline-flex items-center gap-1.5 text-xs text-[#adbbce]">
          {item.dashed ? (
            <span
              className="w-4 h-0 border-t-2 border-dashed flex-shrink-0"
              style={{ borderColor: item.color }}
              aria-hidden="true"
            />
          ) : (
            <span
              className={`${shape === 'square' ? 'w-2.5 h-2.5 rounded-[3px]' : 'w-2.5 h-2.5 rounded-full'} flex-shrink-0`}
              style={{ backgroundColor: item.color }}
              aria-hidden="true"
            />
          )}
          <span className="truncate max-w-[200px]">{item.label}</span>
        </span>
      ))}
    </div>
  )
}

/** Shared empty-data placeholder rendered inside chart containers. */
export function ChartEmpty({ message = 'No data available for this selection.', heightClass = 'h-48' }) {
  return (
    <div
      className={`${heightClass} flex items-center justify-center rounded-[12px] border border-dashed border-[#223043] bg-[#0b1320]/70 px-4 text-center text-sm text-[#93a4bb]`}
    >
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
  badge,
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
        className="w-full flex items-center justify-between gap-3 px-6 py-4 text-left hover:bg-[#162335]/60 transition-colors"
      >
        <div className="min-w-0 flex items-center gap-2.5 flex-wrap">
          <span className="card-title">{title}</span>
          {badge}
          {subtitle && <span className="text-xs text-[#93a4bb] hidden sm:inline">{subtitle}</span>}
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          {!expanded && summary}
          {meta && <span className="text-xs text-[#93a4bb] tabular-nums whitespace-nowrap">{meta}</span>}
          {expanded ? (
            <ChevronUp className="w-4 h-4 text-[#93a4bb]" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#93a4bb]" aria-hidden="true" />
          )}
        </div>
      </button>
      {expanded && (
        <div id={contentId} className="px-6 pb-6 pt-2 border-t border-[#1d2a3a]">
          {children}
        </div>
      )}
    </div>
  )
}

/** Reusable Y-axis category tick for horizontal Recharts bar charts. */
export function CategoryYAxisTick({ x, y, payload, data, maxChars, selectedKeys = [] }) {
  const row = data.find(r => r.label === payload.value)
  const isSel = row && selectedKeys.includes(row.key)
  return (
    <text
      x={x - 8}
      y={y}
      dy={4}
      textAnchor="end"
      fontSize={11.5}
      fontWeight={isSel ? 600 : 500}
      fill={isSel ? '#4be1d2' : row?.isUnknown ? CHART_TOKENS.axisMuted : '#adbbce'}
    >
      <title>{payload.value}</title>
      {axisLabel(payload.value, maxChars)}
    </text>
  )
}
