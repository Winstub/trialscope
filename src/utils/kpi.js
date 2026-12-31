// Executive KPI metrics and actual yearly sparkline series computations.
import { OPEN_STATUSES } from './tokens.js'
import { isEnrollmentOutlier, median, validEnrollment } from './filters.js'

const CURRENT_YEAR = new Date().getFullYear()

/**
 * Build a contiguous yearly sparkline array from actual trial records over the last `windowYears`
 * complete/recent years (capped to available years when the span is narrower).
 */
export function buildYearlySparklines(records, { currentYear = CURRENT_YEAR, windowYears = 10 } = {}) {
  const byYear = new Map()
  let minY = Infinity
  let maxY = -Infinity

  for (const r of records) {
    const y = r.startYear
    if (y === null || y === undefined || y < 1990 || y > currentYear) continue
    if (y < minY) minY = y
    if (y > maxY) maxY = y
    let bucket = byYear.get(y)
    if (!bucket) {
      bucket = { year: y, total: 0, open: 0, late: 0, industry: 0, enrollment: 0 }
      byYear.set(y, bucket)
    }
    bucket.total++
    if (OPEN_STATUSES.includes(r.status)) bucket.open++
    if (r.phases.includes('PHASE3') || r.phases.includes('PHASE4')) bucket.late++
    if (r.sponsorClass === 'INDUSTRY') bucket.industry++
    const ev = validEnrollment(r.enrollment)
    if (ev) bucket.enrollment += ev
  }

  if (minY === Infinity) return []

  const endYear = Math.min(maxY, currentYear)
  const startYear = Math.max(minY, endYear - windowYears + 1)
  const series = []
  for (let y = startYear; y <= endYear; y++) {
    const b = byYear.get(y)
    series.push(b ?? { year: y, total: 0, open: 0, late: 0, industry: 0, enrollment: 0 })
  }
  return series
}

/**
 * Compute YoY percentage delta comparing the most recent complete year against the year before it.
 * Falls back to the last two points in the sparkline when currentYear has no prior complete year.
 */
export function computeYearlyDelta(sparkline, key, { currentYear = CURRENT_YEAR } = {}) {
  if (!sparkline || sparkline.length < 2) return null
  // Prefer comparing last complete year (currentYear - 1) vs (currentYear - 2) if present
  const completeIdx = sparkline.findIndex(p => p.year === currentYear - 1)
  let curr
  let prev
  if (completeIdx >= 1) {
    curr = sparkline[completeIdx]
    prev = sparkline[completeIdx - 1]
  } else {
    curr = sparkline[sparkline.length - 1]
    prev = sparkline[sparkline.length - 2]
  }
  const curVal = curr[key] ?? 0
  const prevVal = prev[key] ?? 0
  if (prevVal === 0) {
    if (curVal === 0) return { pct: 0, direction: 'flat', label: `0% vs ${prev.year}` }
    return { pct: 100, direction: 'up', label: `+${curVal} vs ${prev.year}` }
  }
  const change = Math.round(((curVal - prevVal) / prevVal) * 100)
  const sign = change > 0 ? '+' : ''
  return {
    pct: change,
    direction: change > 0 ? 'up' : change < 0 ? 'down' : 'flat',
    label: `${sign}${change}% (${curr.year} vs ${prev.year})`,
  }
}

/**
 * Compute executive KPI summary + yearly sparkline series from trial records.
 */
export function computeKpiMetrics(records, { currentYear = CURRENT_YEAR, windowYears = 10 } = {}) {
  const n = records.length
  let open = 0
  let late = 0
  let industry = 0
  let enrollSum = 0
  let outliers = 0
  const countries = new Set()
  const sponsors = new Set()
  const enrValues = []

  for (const r of records) {
    if (OPEN_STATUSES.includes(r.status)) open++
    if (r.phases.includes('PHASE3') || r.phases.includes('PHASE4')) late++
    if (r.sponsorClass === 'INDUSTRY') industry++
    if (isEnrollmentOutlier(r.enrollment)) outliers++
    const ev = validEnrollment(r.enrollment)
    if (ev) {
      enrollSum += ev
      enrValues.push(ev)
    }
    for (const c of r.countries) countries.add(c)
    sponsors.add(r.sponsor)
  }

  const sparkline = buildYearlySparklines(records, { currentYear, windowYears })

  return {
    total: n,
    open,
    late,
    industry,
    enrollSum,
    outliers,
    medEnroll: median(enrValues),
    countries: countries.size,
    sponsors: sponsors.size,
    sparkline,
    deltas: {
      total: computeYearlyDelta(sparkline, 'total', { currentYear }),
      open: computeYearlyDelta(sparkline, 'open', { currentYear }),
      late: computeYearlyDelta(sparkline, 'late', { currentYear }),
      industry: computeYearlyDelta(sparkline, 'industry', { currentYear }),
      enrollment: computeYearlyDelta(sparkline, 'enrollment', { currentYear }),
    },
  }
}
