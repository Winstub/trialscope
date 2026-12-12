import { describe, it, expect } from 'vitest'
import { ctgovUrl, ctgovTitle } from '../ctgov.js'
import { EMPTY_FILTERS } from '../filters.js'

describe('ctgovUrl and ctgovTitle', () => {
  it('builds basic search URLs for each field', () => {
    expect(ctgovUrl({ query: 'CAR-T', field: 'intr' })).toEqual({
      url: 'https://clinicaltrials.gov/search?intr=CAR-T',
      exact: true,
      unmapped: [],
    })
    expect(ctgovUrl({ query: 'glioma', field: 'cond' }).url).toBe('https://clinicaltrials.gov/search?cond=glioma')
    expect(ctgovUrl({ query: 'iPSC', field: 'term' }).url).toBe('https://clinicaltrials.gov/search?term=iPSC')
  })

  it('maps statuses, phases, single country/sponsor, and start year range', () => {
    const res = ctgovUrl({
      query: 'CAR-T',
      field: 'intr',
      filters: {
        ...EMPTY_FILTERS,
        status: ['RECRUITING', 'NOT_YET_RECRUITING'],
        phase: ['PHASE2', 'PHASE3'],
        country: ['United States'],
        sponsor: ['Novartis'],
        yearFrom: 2020,
        yearTo: 2024,
      },
    })
    expect(res.exact).toBe(true)
    expect(res.unmapped).toEqual([])
    expect(res.url).toBe(
      'https://clinicaltrials.gov/search?intr=CAR-T&country=United%20States&spons=Novartis&start=2020-01-01_2024-12-31&aggFilters=status:rec%20not,phase:2%203',
    )
  })

  it('marks unmapped filters when website has no equivalent', () => {
    const res = ctgovUrl({
      query: 'CAR-T',
      field: 'intr',
      filters: {
        ...EMPTY_FILTERS,
        phase: ['NA'],
        country: ['United States', 'Canada'],
        sponsor: ['A', 'B'],
        cls: ['INDUSTRY'],
        enr: ['3'],
        text: 'pediatric',
      },
    })
    expect(res.exact).toBe(false)
    expect(res.unmapped).toEqual([
      'Phase: Not Applicable',
      'multiple countries',
      'multiple sponsors',
      'sponsor type',
      'enrollment size',
      'table text filter',
    ])
  })

  it('formats singular/plural tooltips for exact and approximate links', () => {
    expect(ctgovTitle(1, { exact: true, unmapped: [] })).toBe('View 1 study on ClinicalTrials.gov')
    expect(ctgovTitle(1200, { exact: true, unmapped: [] })).toBe('View 1,200 studies on ClinicalTrials.gov')
    expect(ctgovTitle(16, { exact: false, unmapped: ['sponsor type'] })).toContain('sponsor type')
  })

  it('uses resolved siteQuery term and marks label filter unmapped for target searches', () => {
    const res = ctgovUrl({
      query: 'PD-1',
      field: 'target',
      siteQuery: '("PD-1" OR pembrolizumab)',
      filters: { ...EMPTY_FILTERS, label: ['Targets'] },
    })
    expect(res.url).toBe('https://clinicaltrials.gov/search?term=(%22PD-1%22%20OR%20pembrolizumab)')
    expect(res.exact).toBe(false)
    expect(res.unmapped).toContain('target label filter')
  })
})
