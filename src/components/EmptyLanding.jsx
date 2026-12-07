import { Filter, Layers, Microscope, Share2 } from 'lucide-react'
import { EXAMPLE_SEARCHES } from '../utils/constants.js'
import { SEARCH_FIELDS } from '../utils/api.js'

export function ExampleChip({ example, onClick }) {
  return (
    <button
      type="button"
      onClick={() => onClick(example)}
      className="inline-flex items-center gap-1.5 text-sm px-3.5 py-1.5 bg-white hover:bg-brand-50 text-slate-800 hover:text-brand-800 rounded-full font-medium transition-colors border border-slate-300 hover:border-brand-200 shadow-card"
    >
      <span>{example.query}</span>
      {example.field !== 'intr' && (
        <span className="text-[11px] font-medium text-slate-500">· {SEARCH_FIELDS[example.field].label.toLowerCase()}</span>
      )}
    </button>
  )
}

const HIGHLIGHTS = [
  {
    icon: Filter,
    title: 'Interactive cross-filtering',
    text: 'Click any status, phase, sponsor, country, enrollment band, or start year to slice every chart and trial row.',
  },
  {
    icon: Layers,
    title: 'Side-by-side comparison',
    text: 'Add up to 10 searches to compare recruitment mix, phases, routes, and launch timelines head-to-head.',
  },
  {
    icon: Share2,
    title: 'Shareable & exportable',
    text: 'Every filter and sort state is encoded in the URL, with one-click CSV download and clean Print / PDF output.',
  },
]

export default function EmptyLanding({ onSelectExample }) {
  return (
    <section className="py-8 sm:py-12 space-y-8" aria-labelledby="landing-heading">
      <div className="card p-6 sm:p-10 text-center max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-50 text-brand-800 text-xs font-semibold border border-brand-100">
          <Microscope className="w-3.5 h-3.5" aria-hidden="true" />
          Live ClinicalTrials.gov API v2
        </div>
        <h2 id="landing-heading" className="mt-4 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          See the whole clinical trial landscape in seconds
        </h2>
        <p className="text-sm sm:text-[15px] text-slate-600 mt-3 max-w-xl mx-auto leading-relaxed">
          Search an intervention, condition, or any term to inspect recruitment status, development phases,
          sponsors, geography, enrollment, and start-year trends — then drill straight into the trials.
        </p>

        <div className="mt-6 pt-6 border-t border-slate-100">
          <p className="section-kicker mb-3">Try an example search</p>
          <div className="flex flex-wrap justify-center gap-2">
            {EXAMPLE_SEARCHES.map(ex => (
              <ExampleChip key={`${ex.field}:${ex.query}`} example={ex} onClick={onSelectExample} />
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl mx-auto">
        {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
          <div key={title} className="card p-5 flex items-start gap-3.5">
            <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center flex-shrink-0" aria-hidden="true">
              <Icon className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
