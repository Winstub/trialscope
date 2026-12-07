import { Activity, ExternalLink } from 'lucide-react'

export default function Header() {
  return (
    <header className="on-dark bg-slate-900 border-b border-slate-800 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3">
        <div
          className="flex items-center justify-center w-9 h-9 rounded-xl bg-blue-600/20 text-blue-300 ring-1 ring-inset ring-blue-400/30 flex-shrink-0"
          aria-hidden="true"
        >
          <Activity className="w-5 h-5" />
        </div>
        <div className="leading-tight min-w-0">
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-white">TrialScope</h1>
          <p className="text-[11px] text-slate-300 font-medium truncate">
            Clinical trial analytics from ClinicalTrials.gov
          </p>
        </div>
        <a
          href="https://clinicaltrials.gov/data-api/api"
          target="_blank"
          rel="noopener noreferrer"
          className="ml-auto hidden sm:inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white px-2.5 py-1 rounded-lg hover:bg-slate-800/80 transition-colors"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
          <span>Live data · API v2</span>
          <ExternalLink className="w-3 h-3 text-slate-400" aria-hidden="true" />
        </a>
      </div>
    </header>
  )
}
