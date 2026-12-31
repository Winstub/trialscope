import { useMemo, useState } from 'react'
import { ChevronDown, ChevronUp, Info, AlertTriangle, Database } from 'lucide-react'
import { facet } from '../utils/filters.js'
import { fmt } from '../utils/format.js'
import { LABELS } from '../utils/target.js'
import { LABEL_STYLE } from './TargetBadge.jsx'

const SRC_TEXT = { ok: 'ok', failed: 'unreachable', 'no-match': 'no match', skipped: 'not needed' }

export default function TargetPanel({ entry, filters, onToggleLabel }) {
  const { profile, records } = entry
  const [open, setOpen] = useState(false)
  const counts = useMemo(() => facet(records, filters, ['label'], r => r.target?.label), [records, filters])
  const total = LABELS.reduce((sum, label) => sum + (counts.get(label) ?? 0), 0)
  if (!profile) return null
  const src = profile.sources

  return (
    <section className="card card-pad" aria-labelledby="target-h">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id="target-h" className="card-title">
            Target: {profile.id}
            {profile.name && <span className="text-[#93a4bb] font-medium"> · {profile.name}</span>}
          </h3>
          <p className="card-sub">
            Resolved to {profile.aliases.length} name{profile.aliases.length === 1 ? '' : 's'} and{' '}
            {profile.drugs.length} drug / agent name{profile.drugs.length === 1 ? '' : 's'}
            {profile.symbol && (
              <>
                {' · '}gene <b className="font-semibold text-[#f3f7fc]">{profile.symbol}</b>
              </>
            )}
            {profile.ensemblId && (
              <>
                {' '}
                (
                <a
                  className="text-[#4be1d2] hover:underline"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={`https://platform.opentargets.org/target/${profile.ensemblId}`}
                >
                  Open Targets
                </a>
                )
              </>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(o => !o)}
          aria-expanded={open}
          className="btn-secondary btn-compact"
        >
          {open ? <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" /> : <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />}
          {open ? 'Hide' : 'Show'} resolved names
        </button>
      </div>

      {profile.warnings.map(w => (
        <p
          key={w}
          className="mt-3 flex items-start gap-2 text-xs text-[#ffc17a] bg-[#ffc17a]/10 border border-[#ffc17a]/30 rounded-[10px] px-3.5 py-2.5"
          role="note"
        >
          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
          {w}
        </p>
      ))}

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3.5" role="group" aria-label="Filter by target label">
        {LABELS.map(l => {
          const st = LABEL_STYLE[l]
          const n = counts.get(l) ?? 0
          const on = (filters.label ?? []).includes(l)
          return (
            <button
              key={l}
              type="button"
              onClick={() => onToggleLabel(l)}
              aria-pressed={on}
              className={`text-left rounded-[12px] border p-3.5 transition-all hover:-translate-y-0.5 ${st.cardCls} ${
                on ? 'ring-2 ring-[#4be1d2]' : ''
              }`}
            >
              <span className="flex items-center justify-between text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <st.Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  {l}
                </span>
                <span className="tabular-nums opacity-85">
                  {total ? Math.round((n / total) * 100) : 0}%
                </span>
              </span>
              <span className="block mt-1.5 text-2xl font-semibold tabular-nums text-[#f3f7fc]">
                {fmt(n)}
              </span>
              <span className="block mt-1 text-[11px] leading-snug text-[#adbbce]">{st.blurb}</span>
            </button>
          )
        })}
      </div>

      <p className="mt-3.5 text-xs text-[#93a4bb] flex items-start gap-1.5 leading-relaxed">
        <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-[#4be1d2]" aria-hidden="true" />
        <span>
          Labels come from transparent text rules (no AI) applied to each record’s interventions, arms, title, summary,
          eligibility, and outcomes — hover a badge or open the detail drawer for evidence. Ligand/receptor neighbours
          are excluded.
        </span>
      </p>

      {open && (
        <div className="mt-4 space-y-3 text-xs text-[#adbbce] border-t border-[#1d2a3a] pt-4">
          <p className="flex items-center gap-1.5 text-[#93a4bb]">
            <Database className="w-3.5 h-3.5" aria-hidden="true" />
            Sources — bundled list: {src.seed ? 'yes' : 'not listed'} · Open Targets: {SRC_TEXT[src.openTargets]} ·
            ChEMBL: {SRC_TEXT[src.chembl]}
          </p>
          <Chips title="Names searched & matched as the target" items={profile.aliases} tone="pill-blue" />
          <Chips
            title={`Drugs / agents acting on the target (${profile.drugs.length})`}
            items={profile.drugs}
            tone="pill-green"
            max={80}
          />
          {profile.neighbors.map(n => (
            <Chips
              key={n.name}
              title={`Neighbours — not counted as the target: ${n.name}`}
              items={[...n.aliases, ...n.drugs]}
              tone="pill-violet"
              max={40}
            />
          ))}
        </div>
      )}
    </section>
  )
}

function Chips({ title, items, tone, max = 60 }) {
  return (
    <div>
      <p className="font-semibold text-[#f3f7fc] mb-1.5">{title}</p>
      <div className="flex flex-wrap gap-1.5">
        {items.slice(0, max).map((i, k) => (
          <span key={`${i}-${k}`} className={`pill-badge ${tone}`}>
            {i}
          </span>
        ))}
        {items.length > max && <span className="px-2 py-0.5 text-[#93a4bb]">+{items.length - max} more</span>}
      </div>
    </div>
  )
}
