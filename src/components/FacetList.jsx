import { useState } from 'react'
import { ChartEmpty } from './ChartPrimitives.jsx'
import { fmt } from '../utils/format.js'
import { CHART_TOKENS } from '../utils/tokens.js'

/** Ranked, click-to-filter horizontal bars built from accessible buttons. */
export default function FacetList({
  title,
  subtitle,
  items,
  selected = [],
  onToggle,
  maxRows = 8,
  color = CHART_TOKENS.primaryBar,
  footnote,
  emptyText = 'No matching trials in this breakdown.',
}) {
  const [showAll, setShowAll] = useState(false)
  const max = Math.max(1, ...items.map(i => i.count))
  const total = items.reduce((s, i) => s + i.count, 0)
  // Always keep selected rows visible even if outside top-N
  const visible = showAll ? items : items.filter((it, idx) => idx < maxRows || selected.includes(it.key))
  const anySelected = selected.length > 0

  return (
    <div className="card p-5 h-full flex flex-col">
      <div className="mb-3">
        <h3 className="card-title">{title}</h3>
        {subtitle && <p className="card-sub">{subtitle}</p>}
      </div>
      {items.length === 0 ? (
        <div className="flex-1 flex items-center">
          <div className="w-full"><ChartEmpty message={emptyText} heightClass="h-40" /></div>
        </div>
      ) : (
        <ul className="space-y-1 flex-1">
          {visible.map(it => {
            const isSel = selected.includes(it.key)
            const c = it.color ?? color
            return (
              <li key={it.key}>
                <button
                  type="button"
                  onClick={() => onToggle?.(it.key)}
                  aria-pressed={isSel}
                  title={`${it.label} — ${fmt(it.count)} trials. Click to ${isSel ? 'remove filter' : 'filter'}`}
                  className={`group w-full text-left rounded-lg px-2 py-1.5 transition-colors ${
                    isSel
                      ? 'bg-brand-50 ring-1 ring-brand-200'
                      : 'hover:bg-slate-50'
                  } ${anySelected && !isSel ? 'opacity-55 hover:opacity-100' : ''}`}
                >
                  <span className="flex items-baseline justify-between gap-3 text-xs">
                    <span className={`truncate ${isSel ? 'font-semibold text-slate-900' : it.muted ? 'text-slate-500' : 'text-slate-700'}`}>
                      {it.label}
                    </span>
                    <span className="flex-shrink-0 tabular-nums text-slate-600">
                      <span className="font-semibold text-slate-900">{fmt(it.count)}</span>
                      <span className="ml-1.5 text-slate-500 inline-block min-w-[2.4em] text-right">
                        {total ? `${Math.round((it.count / total) * 100)}%` : ''}
                      </span>
                    </span>
                  </span>
                  <span className="mt-1.5 block h-1.5 rounded-full bg-slate-100 overflow-hidden" aria-hidden="true">
                    <span
                      className="block h-full rounded-full transition-[width] duration-200"
                      style={{ width: `${Math.max(2, (it.count / max) * 100)}%`, backgroundColor: c }}
                    />
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {items.length > maxRows && (
        <button
          type="button"
          onClick={() => setShowAll(s => !s)}
          className="mt-2.5 text-xs font-semibold text-brand-700 hover:text-brand-800 hover:underline self-start"
        >
          {showAll ? 'Show fewer' : `Show all ${fmt(items.length)}`}
        </button>
      )}
      {footnote && <p className="mt-2.5 text-[11px] text-slate-500 leading-relaxed">{footnote}</p>}
    </div>
  )
}
