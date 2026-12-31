import { useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Crosshair, Ruler, HelpCircle } from 'lucide-react'

export const LABEL_STYLE = {
  Targets: {
    cls: 'pill-green',
    cardCls: 'bg-[#51dbad]/10 border-[#51dbad]/30 text-[#51dbad]',
    dot: '#51dbad',
    Icon: Crosshair,
    blurb: 'An intervention acts on the target',
  },
  'Measures only': {
    cls: 'pill-amber',
    cardCls: 'bg-[#ffc17a]/10 border-[#ffc17a]/30 text-[#ffc17a]',
    dot: '#ffc17a',
    Icon: Ruler,
    blurb: 'Target only mentioned as biomarker / eligibility / prior therapy / outcome',
  },
  Unclear: {
    cls: 'pill-neutral',
    cardCls: 'bg-[#283446]/60 border-[#384963] text-[#c3cfe1]',
    dot: '#93a4bb',
    Icon: HelpCircle,
    blurb: 'No usable signal, background mention, or acts on a ligand/receptor neighbour',
  },
}

const ROLE_TAG = {
  target:   ['acts on',   'text-[#51dbad]'],
  measure:  ['mention',   'text-[#ffc17a]'],
  neighbor: ['neighbour', 'text-[#aa90ff]'],
  weak:     ['bare',      'text-[#93a4bb]'],
}

export default function TargetBadge({ target }) {
  const [pos, setPos] = useState(null)
  const ref = useRef(null)
  const id = useId()
  if (!target) return null
  const st = LABEL_STYLE[target.label] ?? LABEL_STYLE.Unclear
  const Icon = st.Icon

  function show() {
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    const w = Math.min(380, window.innerWidth - 16)
    const left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8))
    const below = r.bottom + 8 + 260 < window.innerHeight
    setPos({ left, width: w, ...(below ? { top: r.bottom + 6 } : { bottom: window.innerHeight - r.top + 6 }) })
  }

  return (
    <span className="inline-block">
      <button
        ref={ref}
        type="button"
        aria-describedby={pos ? id : undefined}
        onMouseEnter={show}
        onMouseLeave={() => setPos(null)}
        onFocus={show}
        onBlur={() => setPos(null)}
        onClick={e => {
          e.stopPropagation()
          show()
        }}
        className={`pill-badge cursor-help ${st.cls}`}
      >
        <Icon className="w-3 h-3" aria-hidden="true" />
        {target.label}
      </button>
      {pos &&
        createPortal(
          <div
            id={id}
            role="tooltip"
            style={{ position: 'fixed', zIndex: 70, ...pos }}
            className="pointer-events-none rounded-[12px] border border-[#223043] bg-[#172538fa] backdrop-blur-md shadow-card-hover p-3.5 text-left text-xs text-[#adbbce] leading-snug"
          >
            <p className="font-semibold text-[#f3f7fc]">{target.label}</p>
            <p className="mt-0.5 text-[#93a4bb]">{target.reason}</p>
            {target.evidence.length > 0 && (
              <ul className="mt-2.5 space-y-2 max-h-56 overflow-auto">
                {target.evidence.slice(0, 4).map((e, i) => {
                  const [tag, tone] = ROLE_TAG[e.role] ?? ROLE_TAG.weak
                  return (
                    <li
                      key={i}
                      className="border-l-2 pl-2.5"
                      style={{
                        borderColor:
                          e.role === 'target'
                            ? '#51dbad'
                            : e.role === 'measure'
                              ? '#ffc17a'
                              : e.role === 'neighbor'
                                ? '#aa90ff'
                                : '#475569',
                      }}
                    >
                      <span className={`font-semibold ${tone}`}>{tag}</span>{' '}
                      <span className="text-[#93a4bb]">· {e.where}</span>
                      <p className="text-[#f3f7fc] mt-0.5">“{e.snippet}”</p>
                      <p className="text-[11px] text-[#93a4bb]">
                        <b className="font-semibold text-[#adbbce]">{e.matched}</b> — {e.note}
                      </p>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>,
          document.body,
        )}
    </span>
  )
}
