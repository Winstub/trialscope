import { describe, it, expect } from 'vitest'
import { buildYearlySparklines, computeKpiMetrics, computeYearlyDelta } from '../kpi.js'

const makeTrial = (overrides = {}) => ({
  id: 'NCT0001',
  status: 'RECRUITING',
  phases: ['PHASE2'],
  sponsor: 'Sponsor A',
  sponsorClass: 'INDUSTRY',
  enrollment: 100,
  startYear: 2024,
  countries: ['United States'],
  ...overrides,
})

describe('KPI and yearly sparkline calculations', () => {
  it('builds contiguous yearly sparkline series from actual trial records', () => {
    const records = [
      makeTrial({ id: 'NCT1', startYear: 2022, status: 'COMPLETED', phases: ['PHASE1'], enrollment: 40 }),
      makeTrial({ id: 'NCT2', startYear: 2024, status: 'RECRUITING', phases: ['PHASE3'], enrollment: 200 }),
      makeTrial({ id: 'NCT3', startYear: 2024, status: 'NOT_YET_RECRUITING', phases: ['PHASE4'], enrollment: 300, sponsorClass: 'OTHER' }),
      makeTrial({ id: 'NCT4', startYear: null, status: 'RECRUITING', phases: ['PHASE3'], enrollment: 50 }),
    ]

    const series = buildYearlySparklines(records, { currentYear: 2025, windowYears: 10 })
    expect(series).toEqual([
      { year: 2022, total: 1, open: 0, late: 0, industry: 1, enrollment: 40 },
      { year: 2023, total: 0, open: 0, late: 0, industry: 0, enrollment: 0 },
      { year: 2024, total: 2, open: 2, late: 2, industry: 1, enrollment: 500 },
    ])
  })

  it('caps sparkline length to windowYears and excludes future planned years', () => {
    const records = [
      makeTrial({ startYear: 2010 }),
      makeTrial({ startYear: 2020 }),
      makeTrial({ startYear: 2025 }),
      makeTrial({ startYear: 2029 }), // future planned year excluded from historical sparkline
    ]
    const series = buildYearlySparklines(records, { currentYear: 2025, windowYears: 5 })
    expect(series.map(p => p.year)).toEqual([2021, 2022, 2023, 2024, 2025])
    expect(series[4].total).toBe(1)
  })

  it('computes YoY delta comparing last complete year against the preceding year', () => {
    const sparkline = [
      { year: 2023, total: 10, open: 4 },
      { year: 2024, total: 15, open: 2 },
      { year: 2025, total: 3, open: 3 },
    ]
    const up = computeYearlyDelta(sparkline, 'total', { currentYear: 2025 })
    expect(up).toEqual({ pct: 50, direction: 'up', label: '+50% (2024 vs 2023)' })

    const down = computeYearlyDelta(sparkline, 'open', { currentYear: 2025 })
    expect(down).toEqual({ pct: -50, direction: 'down', label: '-50% (2024 vs 2023)' })
  })

  it('computes executive KPI aggregates while excluding enrollment outliers', () => {
    const records = [
      makeTrial({ id: 'NCT1', status: 'RECRUITING', phases: ['PHASE3'], sponsor: 'Acme', sponsorClass: 'INDUSTRY', enrollment: 100, countries: ['United States', 'Germany'], startYear: 2023 }),
      makeTrial({ id: 'NCT2', status: 'COMPLETED', phases: ['PHASE2'], sponsor: 'University', sponsorClass: 'OTHER', enrollment: 300, countries: ['United States'], startYear: 2024 }),
      makeTrial({ id: 'NCT3', status: 'ACTIVE_NOT_RECRUITING', phases: ['PHASE4'], sponsor: 'Acme', sponsorClass: 'INDUSTRY', enrollment: 99_999_999, countries: ['Japan'], startYear: 2024 }),
    ]

    const k = computeKpiMetrics(records, { currentYear: 2025 })
    expect(k.total).toBe(3)
    expect(k.open).toBe(1)
    expect(k.late).toBe(2)
    expect(k.industry).toBe(2)
    expect(k.enrollSum).toBe(400)
    expect(k.outliers).toBe(1)
    expect(k.medEnroll).toBe(200)
    expect(k.countries).toBe(3)
    expect(k.sponsors).toBe(2)
    expect(k.sparkline).toHaveLength(2)
    expect(k.deltas.total).toEqual({ pct: 100, direction: 'up', label: '+100% (2024 vs 2023)' })
  })
})
