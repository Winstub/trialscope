import { BarChart3, Globe2, GitCompareArrows, BookmarkCheck } from 'lucide-react'
import { EXAMPLE_SEARCHES } from '../utils/constants.js'
import { SEARCH_FIELDS } from '../utils/api.js'

export function ExampleChip({ example, onClick }) {
  return (
    <button
      type="button"
      onClick={() => onClick(example)}
      className="inline-flex items-center gap-1.5 text-xs sm:text-sm px-3.5 py-2 bg-[#111d2def] hover:bg-[#18283e] text-[#f3f7fc] hover:text-[#4be1d2] rounded-[10px] font-medium transition-all border border-[#2b394c] hover:border-[#4be1d2]/60"
    >
      <span>{example.query}</span>
      {example.field !== 'intr' && (
        <span
          className={`text-[11px] ${
            example.field === 'target' ? 'font-semibold text-[#51dbad]' : 'font-medium text-[#93a4bb]'
          }`}
        >
          · {SEARCH_FIELDS[example.field].label.toLowerCase()}
        </span>
      )}
    </button>
  )
}

const HIGHLIGHTS = [
  {
    Icon: BarChart3,
    accent: '#4be1d2',
    title: 'Executive Overview',
    desc: 'Yearly KPI sparklines, gradient timelines, Phase × Status heatmaps, and Sponsor-by-Phase competitive landscapes.',
  },
  {
    Icon: Globe2,
    accent: '#66acff',
    title: 'Global Geography',
    desc: 'Interactive choropleth world map and country rankings with instant cross-filtering across regions.',
  },
  {
    Icon: BookmarkCheck,
    accent: '#aa90ff',
    title: 'Trial Drawer & Bookmarks',
    desc: 'Inspect eligibility, key dates, interventions, and target evidence in a 492px slide-over drawer with saved trials.',
  },
  {
    Icon: GitCompareArrows,
    accent: '#ffc17a',
    title: 'Multi-Query Compare',
    desc: 'Stack up to 10 searches side-by-side with overlaid timelines, KPI comparisons, and shareable URLs.',
  },
]

export default function EmptyLanding({ onSelectExample }) {
  return (
    <section className="py-4 sm:py-6 space-y-6" aria-labelledby="landing-heading">
      <div className="card card-pad relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl opacity-35"
          style={{ background: 'radial-gradient(circle, rgba(75, 225, 210, 0.35), transparent 70%)' }}
          aria-hidden="true"
        />
        <div className="relative max-w-3xl">
          <p className="section-kicker text-[#4be1d2] mb-2">Public ClinicalTrials.gov API v2 · Open Targets · ChEMBL</p>
          <h2 id="landing-heading" className="section-h2 text-[1.45rem] sm:text-[1.7rem]">
            Launch an instant clinical pipeline analysis
          </h2>
          <p className="text-sm text-[#adbbce] mt-2.5 leading-relaxed">
            Search any intervention, disease condition, free-text term, or molecular target (such as PD-1, VEGF, HER2,
            or CD19). Every visualization acts as an independent cross-filter, streams progressively as API pages arrive,
            and exports cleanly to CSV.
          </p>
        </div>

        <div className="relative mt-6 pt-5 border-t border-[#1d2a3a]">
          <p className="section-kicker mb-3">Quick-start example queries</p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_SEARCHES.map(ex => (
              <ExampleChip key={`${ex.field}:${ex.query}`} example={ex} onClick={onSelectExample} />
            ))}
          </div>
        </div>
      </div>

      <div className="kpi-grid">
        {HIGHLIGHTS.map(({ Icon, accent, title, desc }) => (
          <div key={title} className="card card-pad relative overflow-hidden">
            <span
              className="absolute top-0 left-0 right-0 h-[2px]"
              style={{ background: `linear-gradient(90deg, ${accent}, transparent)` }}
              aria-hidden="true"
            />
            <span
              className="w-9 h-9 rounded-[10px] inline-flex items-center justify-center mb-3.5"
              style={{
                backgroundColor: `${accent}1e`,
                border: `1px solid ${accent}45`,
                color: accent,
              }}
              aria-hidden="true"
            >
              <Icon className="w-[18px] h-[18px]" strokeWidth={1.8} />
            </span>
            <h3 className="panel-h3">{title}</h3>
            <p className="text-xs text-[#adbbce] mt-1.5 leading-relaxed">{desc}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
