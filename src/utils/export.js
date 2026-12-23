import { csvCell, downloadBlob, slug } from './format.js'

const BASE_HEADERS = [
  'NCT ID', 'URL', 'Title', 'Status', 'Phase', 'Lead sponsor', 'Sponsor class', 'Conditions',
  'Enrollment', 'Enrollment type', 'Start date', 'Completion date', 'Countries', 'Intervention types', 'Routes',
]

/** Serialize trial records into an RFC-4180 CSV string with CRLF line endings. */
export function toCsv(rows, withSearch = false) {
  const head = withSearch ? ['Search', ...BASE_HEADERS] : BASE_HEADERS
  const lines = [head.map(csvCell).join(',')]
  for (const r of rows) {
    lines.push([
      ...(withSearch ? [r._search] : []),
      r.id, `https://clinicaltrials.gov/study/${r.id}`, r.title, r.status, r.phases.join('|'),
      r.sponsor, r.sponsorClass, r.conditions.join('; '), r.enrollment ?? '', r.enrollmentType ?? '',
      r.startDate ?? '', r.endDate ?? '', r.countries.join('; '), r.interventionTypes.join('; '), r.routes.join('; '),
    ].map(csvCell).join(','))
  }
  return lines.join('\r\n')
}

export function exportTrialsCsv({ showCompare, searches, activeResult, sorted }) {
  if (showCompare) {
    const rows = searches.flatMap(s => s.records.map(r => ({ ...r, _search: s.query })))
    const name = `trialscope_compare_${slug(searches.map(s => s.query).join('-'))}_${rows.length}.csv`
    downloadBlob(name, toCsv(rows, true))
    return
  }
  if (activeResult) {
    const name = `trialscope_${slug(activeResult.query)}_${sorted.length}-trials.csv`
    downloadBlob(name, toCsv(sorted, false))
  }
}
