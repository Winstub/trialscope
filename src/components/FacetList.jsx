import { useState } from 'react'
import { ChartEmpty } from './ChartPrimitives.jsx'
import { fmt } from '../utils/format.js'
import { CHART_TOKENS } from '../utils/tokens.js'

/** Ranked, click-to-filter 6px rounded horizontal bars with sibling-preserving dimming. */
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
  const anySel = selected.length > 0
  const visible = showAll ? items : items.filter((it, idx) => idx < maxRows || selected.includes(it.key))

  return (
    <div className="card card-pad h-full flex flex-col">
      <div className="mb-3.5 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="card-title">{title}</h3>
          {subtitle && <p className="card-sub">{subtitle}</p>}
        </div>
        {anySel && (
          <span className="pill-badge pill-cyan text-[10px] tabular-nums flex-shrink-0">
            {selected.length} active
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <div className="flex-1 flex items-center">
          <div className="w-full">
            <ChartEmpty message={emptyText} heightClass="h-40" />
          </div>
        </div>
      ) : (
        <ul className="space-y-1.5 flex-1">
          {visible.map(it => {
            const isSel = selected.includes(it.key)
            const dimmed = anySel && !isSel
            const c = it.color ?? color
            return (
              <li key={it.key}>
                <button
                  type="button"
                  onClick={() => onToggle?.(it.key)}
                  aria-pressed={isSel}
                  title={`${it.label} — ${fmt(it.count)} trials. Click to ${isSel ? 'remove filter' : 'filter'}`}
                  className={`group w-full text-left rounded-[10px] px-2.5 py-2 transition-all ${
                    isSel
                      ? 'bg-[#18293f] ring-1 ring-[#4be1d2]/60'
                      : 'hover:bg-[#172538]'
                  } ${dimmed ? 'opacity-65 hover:opacity-100' : ''}`}
                >
                  <span className="flex items-baseline justify-between gap-3 text-xs">
                    <span
                      className={`truncate ${
                        isSel
                          ? 'font-semibold text-[#4be1d2]'
                          : it.muted
                            ? 'text-[#93a4bb]'
                            : 'text-[#f3f7fc] group-hover:text-white'
                      }`}
                    >
                      {it.label}
                    </span>
                    <span className="flex-shrink-0 tabular-nums text-[#93a4bb]">
                      <span className="font-semibold text-[#f3f7fc]">{fmt(it.count)}</span>
                      <span className="ml-1.5 text-[#93a4bb] inline-block min-w-[2.5em] text-right">
                        {total ? `${Math.round((it.count / total) * 100)}%` : ''}
                      </span>
                    </span>
                  </span>
                  <span
                    className="mt-1.5 block h-[6px] rounded-[6px] bg-[#1a283b] overflow-hidden"
                    aria-hidden="true"
                  >
                    <span
                      className="block h-full rounded-[6px] transition-[width] duration-200"
                      style={{
                        width: `${Math.max(3, (it.count / max) * 100)}%`,
                        backgroundColor: c,
                        opacity: dimmed ? 0.45 : 1,
                      }}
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
          aria-expanded={showAll}
          className="mt-3 no-print text-xs font-semibold text-[#4be1d2] hover:text-[#7cf0e4] hover:underline self-start"
        >
          {showAll ? 'Show fewer' : `Show all ${fmt(items.length)}`}
        </button>
      )}
      {footnote && <p className="mt-2.5 text-[11px] text-[#93a4bb] leading-relaxed">{footnote}</p>}
    </div>
  )
}
