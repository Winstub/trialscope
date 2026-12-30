import { Activity, BarChart3, Globe2, Table2, GitCompareArrows, ExternalLink, Bookmark } from 'lucide-react'
import { fmt } from '../utils/format.js'

const NAV_ITEMS = [
  { key: 'overview',  label: 'Overview',  Icon: BarChart3 },
  { key: 'geography', label: 'Geography', Icon: Globe2 },
  { key: 'trials',    label: 'Trials',    Icon: Table2 },
  { key: 'compare',   label: 'Compare',   Icon: GitCompareArrows },
]

export default function Header({
  activeView,
  onSelectView,
  filteredCount = 0,
  searchCount = 0,
  bookmarkCount = 0,
  hasResults = false,
}) {
  return (
    <header className="top-header no-print">
      <div className="top-header-inner max-w-[1490px] mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
        {/* Brand */}
        <button
          type="button"
          onClick={() => onSelectView('overview')}
          className="flex items-center gap-3 py-3 text-left group focus-visible:outline-none"
        >
          <div
            className="flex items-center justify-center w-10 h-10 rounded-[11px] flex-shrink-0 transition-transform duration-200 group-hover:scale-[1.03]"
            style={{
              background: 'linear-gradient(135deg, rgba(75, 225, 210, 0.2), rgba(102, 172, 255, 0.12))',
              border: '1px solid rgba(75, 225, 210, 0.38)',
              boxShadow: '0 0 18px rgba(75, 225, 210, 0.18)',
            }}
            aria-hidden="true"
          >
            <Activity className="w-5 h-5 text-[#4be1d2]" strokeWidth={2.2} />
          </div>
          <div className="leading-tight min-w-0">
            <span className="block text-[1.05rem] font-bold tracking-[-0.02em] text-[#f3f7fc]">
              TrialScope
            </span>
            <span className="block text-[11px] text-[#93a4bb] font-medium truncate">
              Clinical Intelligence · CT.gov v2
            </span>
          </div>
        </button>

        {/* Top-nav view tabs (NO sidebar) */}
        <nav className="top-nav-bar flex items-center gap-1 sm:gap-2" aria-label="Primary views">
          {NAV_ITEMS.map(({ key, label, Icon }) => {
            const active = activeView === key
            let badge = null
            if (key === 'trials' && hasResults) badge = fmt(filteredCount)
            else if (key === 'compare' && searchCount >= 2) badge = String(searchCount)
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelectView(key)}
                aria-current={active ? 'page' : undefined}
                className={`nav-tab ${active ? 'nav-tab-active' : ''}`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" strokeWidth={active ? 2.1 : 1.75} aria-hidden="true" />
                <span>{label}</span>
                {badge !== null && (
                  <span
                    className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold tabular-nums ${
                      active
                        ? 'bg-[#4be1d2]/15 text-[#4be1d2] border border-[#4be1d2]/30'
                        : 'bg-[#1c2a3d] text-[#adbbce]'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        {/* Right status / bookmarks quick-jump */}
        <div className="flex items-center gap-2.5 py-2">
          {bookmarkCount > 0 && hasResults && (
            <button
              type="button"
              onClick={() => onSelectView('trials')}
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] text-xs font-medium bg-[#111d2def] border border-[#2b394c] text-[#ffc17a] hover:border-[#ffc17a]/50 transition-colors tabular-nums"
              title="View bookmarked trials in Trials tab"
            >
              <Bookmark className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
              <span>{bookmarkCount} saved</span>
            </button>
          )}
          <a
            href="https://clinicaltrials.gov/data-api/api"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden xl:inline-flex items-center gap-1.5 text-xs text-[#adbbce] hover:text-[#f3f7fc] px-3 py-1.5 rounded-[10px] bg-[#111d2def] border border-[#223043] hover:border-[#344966] transition-colors"
          >
            <span className="w-2 h-2 rounded-full bg-[#51dbad] shadow-[0_0_8px_#51dbad]" aria-hidden="true" />
            <span>Live API v2</span>
            <ExternalLink className="w-3 h-3 text-[#93a4bb]" aria-hidden="true" />
          </a>
        </div>
      </div>
    </header>
  )
}
