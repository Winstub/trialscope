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
        <span className={`text-[11px] ${example.field === 'target' ? 'font-semibold text-emerald-700' : 'font-medium text-slate-500'}`}>
          · {SEARCH_FIELDS[example.field].label.toLowerCase()}
        </span>
      )}
    </button>
  )
}

export default function EmptyLanding({ onSelectExample }) {
  return (
    <section className="py-4 sm:py-10" aria-labelledby="landing-heading">
      <div className="card bg-gradient-to-br from-white to-brand-50/70 p-6 sm:p-10 max-w-3xl mx-auto">
        <h2 id="landing-heading" className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900">
          Explore clinical trials
        </h2>
        <p className="text-sm sm:text-[15px] text-slate-600 mt-3 max-w-xl leading-relaxed">
          Search ClinicalTrials.gov by intervention, condition, keyword, or molecular target (PD-1, VEGF, HER2…) to
          separate trials that act on a target from those that only measure it. Filter results by phase,
          recruitment status, and more, or add a second search to compare trial activity.
        </p>

        <div className="mt-6 pt-6 border-t border-brand-200/70">
          <p className="section-kicker mb-3">Try an example search</p>
          <div className="flex flex-wrap justify-center gap-2">
            {EXAMPLE_SEARCHES.map(ex => (
              <ExampleChip key={`${ex.field}:${ex.query}`} example={ex} onClick={onSelectExample} />
            ))}
          </div>
        </div>
      </div>

    </section>
  )
}
