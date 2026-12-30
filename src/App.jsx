import { useCallback, useEffect, useRef, useState } from 'react'
import Header from './components/Header.jsx'
import SearchToolbar from './components/SearchToolbar.jsx'
import ActiveFiltersBar from './components/ActiveFiltersBar.jsx'
import LoadingProgress, { DashboardSkeleton } from './components/LoadingProgress.jsx'
import Dashboard from './components/Dashboard.jsx'
import GeographyView from './components/GeographyView.jsx'
import TrialTable from './components/TrialTable.jsx'
import TrialDetailDrawer from './components/TrialDetailDrawer.jsx'
import ComparisonView from './components/ComparisonView.jsx'
import EmptyLanding from './components/EmptyLanding.jsx'
import { ErrorBanner, NoResultsCard, PartialResultsBanner } from './components/StatusBanners.jsx'
import useTrialSearches from './hooks/useTrialSearches.js'
import { formatTimestamp } from './utils/api.js'
import { exportTrialsCsv } from './utils/export.js'

export default function App() {
  const state = useTrialSearches()
  const [copied, setCopied] = useState(false)
  const [drawerState, setDrawerState] = useState({ searchId: null, trial: null })
  const copyTimerRef = useRef(null)

  useEffect(() => () => clearTimeout(copyTimerRef.current), [])

  const selectedTrial =
    drawerState.trial && drawerState.searchId === state.activeResult?.id
      ? drawerState.trial
      : null

  const openTrialDrawer = useCallback(
    trial => setDrawerState({ searchId: state.activeResult?.id ?? null, trial }),
    [state.activeResult?.id],
  )
  const closeTrialDrawer = useCallback(() => setDrawerState({ searchId: null, trial: null }), [])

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

  const {
    activeResult,
    activeView,
    showCompare,
    hasResults,
    loading,
    pending,
    progress,
    error,
    notice,
    latestRetrievedAt,
  } = state

  const showLanding = !hasResults && !loading && !error && !notice && activeView !== 'compare'

  return (
    <div className="min-h-screen flex flex-col bg-[#070e18] text-[#f3f7fc]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#4be1d2] focus:text-[#052824] focus:font-semibold focus:rounded-[10px]"
      >
        Skip to main content
      </a>

      <Header
        activeView={activeView}
        onSelectView={state.selectView}
        filteredCount={state.filtered.length}
        searchCount={state.searches.length}
        bookmarkCount={state.bookmarks.length}
        hasResults={hasResults}
      />

      <SearchToolbar
        searches={state.searches}
        activeTab={state.activeTab}
        activeResult={activeResult}
        showCompare={showCompare}
        loading={loading}
        history={state.history}
        atMax={state.atMax}
        restoring={!state.ready && loading && !hasResults}
        hasResults={hasResults}
        canExport={(showCompare && state.searches.length >= 2) || Boolean(activeResult)}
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

      <main
        id="main"
        tabIndex={-1}
        className="flex-1 max-w-[1490px] w-full mx-auto px-4 sm:px-6 py-6 space-y-5"
      >
        {hasResults && (
          <div className="print-only text-xs [overflow-wrap:anywhere] text-slate-700 pb-2 border-b border-slate-300">
            TrialScope · {activeResult?.query ?? state.searches.map(s => s.query).join(' vs ')} · retrieved{' '}
            {formatTimestamp(latestRetrievedAt)} · data from ClinicalTrials.gov
          </div>
        )}

        {/* Compact non-blocking loading indicator while streaming remaining pages */}
        {loading && (
          <LoadingProgress
            loaded={progress.loaded}
            total={progress.total}
            page={progress.page}
            retry={progress.retry}
            phase={progress.phase}
            query={pending?.query ?? ''}
            onCancel={state.cancelLoading}
            compact={hasResults}
          />
        )}

        {loading && !hasResults && <DashboardSkeleton />}

        {error && !loading && (
          <ErrorBanner error={error} onRetry={state.runSearch} onDismiss={state.dismissError} />
        )}

        {notice && !loading && !hasResults && (
          <NoResultsCard notice={notice} onRunSearch={state.runSearch} />
        )}

        {/* Compare View */}
        {activeView === 'compare' && (
          <ComparisonView
            key={state.searches.map(s => s.id).join('-')}
            searches={state.searches}
            onRetry={state.runSearch}
            onRunSearch={state.runSearch}
            loading={loading}
          />
        )}

        {/* Single-Search Views: Overview, Geography, Trials */}
        {activeView !== 'compare' && activeResult && (
          <>
            {(activeResult.truncated || activeResult.incomplete) && (
              <PartialResultsBanner
                entry={activeResult}
                onRetry={() => state.runSearch(activeResult, { refresh: true })}
                loading={loading}
              />
            )}

            <ActiveFiltersBar filters={state.filters} setFilters={state.setFilters} />

            {activeView === 'overview' && (
              <Dashboard
                key={activeResult.id}
                entry={activeResult}
                filters={state.filters}
                setFilters={state.setFilters}
                filtered={state.filtered}
              />
            )}

            {activeView === 'geography' && (
              <GeographyView
                key={`geo-${activeResult.id}`}
                entry={activeResult}
                filters={state.filters}
                setFilters={state.setFilters}
                filtered={state.filtered}
              />
            )}

            {activeView === 'trials' && (
              <TrialTable
                key={`tbl-${activeResult.id}`}
                rows={state.sorted}
                totalBeforeFilter={activeResult.records.length}
                sort={state.sort}
                dir={state.dir}
                onSort={state.onSort}
                text={state.filters.text}
                onText={t => state.setFilters(f => ({ ...f, text: t }))}
                onExport={handleExport}
                bookmarks={state.bookmarks}
                onToggleBookmark={state.toggleBookmark}
                onSelectTrial={openTrialDrawer}
                selectedTrialId={selectedTrial?.id ?? null}
                showTarget={activeResult.field === 'target'}
              />
            )}
          </>
        )}

        {showLanding && <EmptyLanding onSelectExample={state.runSearch} />}
      </main>

      {/* Right-Side 492px Trial Detail Drawer */}
      <TrialDetailDrawer
        trial={selectedTrial}
        isSaved={Boolean(selectedTrial && state.bookmarks.includes(selectedTrial.id))}
        onToggleBookmark={state.toggleBookmark}
        onClose={closeTrialDrawer}
      />

      <footer className="no-print border-t border-[#1d2a3a] bg-[#090f1a] mt-10">
        <div className="max-w-[1490px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row gap-2 sm:items-center sm:justify-between text-xs text-[#93a4bb]">
          <span className="tabular-nums">
            Public data from{' '}
            <a
              href="https://clinicaltrials.gov"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#4be1d2] hover:underline font-medium"
            >
              ClinicalTrials.gov
            </a>{' '}
            API v2 (NLM/NIH)
            {latestRetrievedAt ? ` · data retrieved ${formatTimestamp(latestRetrievedAt)}` : ''}
          </span>
          <span>For research &amp; informational purposes only. Not for clinical decision-making.</span>
        </div>
      </footer>
    </div>
  )
}
