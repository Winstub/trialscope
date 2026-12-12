import { useCallback, useEffect, useRef, useState } from 'react'
import { Filter } from 'lucide-react'
import Header from './components/Header.jsx'
import SearchToolbar from './components/SearchToolbar.jsx'
import LoadingProgress, { DashboardSkeleton } from './components/LoadingProgress.jsx'
import Dashboard from './components/Dashboard.jsx'
import ComparisonView from './components/ComparisonView.jsx'
import EmptyLanding from './components/EmptyLanding.jsx'
import { ErrorBanner, NoResultsCard, PartialResultsBanner } from './components/StatusBanners.jsx'
import useTrialSearches from './hooks/useTrialSearches.js'
import { formatDate, SEARCH_FIELDS } from './utils/api.js'
import { exportTrialsCsv } from './utils/export.js'
import { fmt } from './utils/format.js'

export default function App() {
  const state = useTrialSearches()
  const [copied, setCopied] = useState(false)
  const copyTimerRef = useRef(null)

  useEffect(() => () => clearTimeout(copyTimerRef.current), [])

  const handleExport = useCallback(() => {
    exportTrialsCsv({
      showCompare: state.showCompare,
      searches: state.searches,
      activeResult: state.activeResult,
      sorted: state.sorted,
    })
  }, [state.showCompare, state.searches, state.activeResult, state.sorted])

  const copyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
    } catch {
      window.prompt('Copy this link:', window.location.href)
      return
    }
    setCopied(true)
    clearTimeout(copyTimerRef.current)
    copyTimerRef.current = setTimeout(() => setCopied(false), 2000)
  }, [])

  const { activeResult, showCompare, hasResults, loading, pending, progress, error, notice } = state

  return (
    <div className="min-h-screen flex flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:px-3 focus:py-2 focus:bg-white focus:rounded-lg focus:shadow"
      >
        Skip to main content
      </a>

      <div className="no-print"><Header /></div>

      <SearchToolbar
        searches={state.searches}
        activeTab={state.activeTab}
        loading={loading}
        history={state.history}
        atMax={state.atMax}
        restoring={!state.ready}
        hasResults={hasResults}
        canExport={showCompare || Boolean(activeResult)}
        copied={copied}
        onSearch={state.handleSearch}
        onClearHistory={state.clearHistory}
        onSelectTab={state.selectTab}
        onRemoveSearch={state.removeSearch}
        onCopyLink={copyLink}
        onExport={handleExport}
        onPrint={() => window.print()}
        onClearAll={state.clearAll}
      />

      <main id="main" tabIndex={-1} className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {hasResults && (
          <div className="print-only text-xs [overflow-wrap:anywhere] text-slate-600 pb-2 border-b border-slate-200">
            TrialScope · {activeResult?.query ?? state.searches.map(s => s.query).join(' vs ')} · generated{' '}
            {new Date().toLocaleDateString('en-US', { dateStyle: 'long' })} · data from ClinicalTrials.gov
          </div>
        )}

        {loading && (
          <LoadingProgress
            loaded={progress.loaded}
            total={progress.total}
            page={progress.page}
            retry={progress.retry}
            phase={progress.phase}
            query={pending?.query ?? ''}
            onCancel={state.cancelLoading}
          />
        )}
        {loading && !hasResults && <DashboardSkeleton />}

        {error && state.ready && !loading && (
          <ErrorBanner error={error} onRetry={state.runSearch} onDismiss={state.dismissError} />
        )}

        {notice && state.ready && !loading && (
          <NoResultsCard notice={notice} onRunSearch={state.runSearch} />
        )}

        {showCompare && (
          <ComparisonView key={state.searches.map(s => s.id).join('-')} searches={state.searches} onRetry={state.runSearch} loading={loading} />
        )}

        {activeResult && !showCompare && (
          <>
            <div className="flex items-end justify-between flex-wrap gap-2">
              <div className="min-w-0">
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2.5 flex-wrap">
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: activeResult.color }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 [overflow-wrap:anywhere]">{activeResult.query}</span>
                  </span>
                  <span className="text-slate-500 font-medium text-sm sm:text-base">
                    · {SEARCH_FIELDS[activeResult.field].label.toLowerCase()} search
                  </span>
                </h2>
                <p className="text-sm text-slate-600 mt-0.5 tabular-nums">
                  {fmt(activeResult.records.length)} trials analysed
                  {activeResult.totalCount > activeResult.records.length &&
                    ` of ${fmt(activeResult.totalCount)} on ClinicalTrials.gov`}
                </p>
              </div>
              <p className="text-xs text-slate-500 flex items-center gap-1.5 no-print">
                <Filter className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                Select a filter to update the dashboard and trial table
              </p>
            </div>

            {(activeResult.truncated || activeResult.incomplete) && (
              <PartialResultsBanner entry={activeResult} onRetry={() => state.runSearch(activeResult, { refresh: true })} loading={loading} />
            )}

            <Dashboard
              key={activeResult.id}
              entry={activeResult}
              filters={state.filters}
              setFilters={state.setFilters}
              filtered={state.filtered}
              sorted={state.sorted}
              sort={state.sort}
              dir={state.dir}
              onSort={state.onSort}
              onExport={handleExport}
            />
          </>
        )}

        {!hasResults && !loading && !error && !notice && (
          <EmptyLanding onSelectExample={state.runSearch} />
        )}
      </main>

      <footer className="no-print border-t border-slate-200/90 bg-white mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row gap-1.5 sm:items-center sm:justify-between text-xs text-slate-500">
          <span>
            Data from{' '}
            <a
              href="https://clinicaltrials.gov"
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand-700 hover:text-brand-800 hover:underline font-medium"
            >
              ClinicalTrials.gov
            </a>{' '}
            API v2 (NLM/NIH)
            {activeResult ? ` · retrieved ${formatDate(new Date().toISOString().slice(0, 10))}` : ''}
          </span>
          <span>For research purposes only. Not for clinical decision-making.</span>
        </div>
      </footer>
    </div>
  )
}
