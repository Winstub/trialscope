import { describe, it, expect } from 'vitest'
import {
  ENROLLMENT_BINS,
  EMPTY_FILTERS,
  isEnrollmentOutlier,
  validEnrollment,
  enrollmentBin,
  hasFilters,
  matchesText,
  passes,
  applyFilters,
  facet,
  facetDimensionByGroup,
  getTabFilters,
  updateTabFilters,
  topN,
  median,
  parseSearchToken,
  searchToken,
  searchKey,
  readUrlState,
  buildUrlSearch,
} from '../filters.js'

const makeRecord = (overrides = {}) => ({
  id: 'NCT00000001',
  title: 'CAR-T Cell Therapy in Relapsed Lymphoma',
  status: 'RECRUITING',
  phases: ['PHASE2'],
  sponsor: 'Memorial Sloan Kettering',
  sponsorClass: 'OTHER',
  conditions: ['Diffuse Large B-Cell Lymphoma', 'Non-Hodgkin Lymphoma'],
  interventions: ['CD19 CAR-T'],
  enrollment: 120,
  enrollmentType: 'ESTIMATED',
  startDate: '2023-05-01',
  startTs: Date.UTC(2023, 4, 1),
  startYear: 2023,
  endDate: '2026-12-01',
  endTs: Date.UTC(2026, 11, 1),
  countries: ['United States', 'Canada'],
  routes: ['Intravenous'],
  interventionTypes: ['BIOLOGICAL'],
  studyType: 'INTERVENTIONAL',
  purpose: 'TREATMENT',
  ages: ['ADULT', 'OLDER_ADULT'],
  sex: 'ALL',
  masking: 'NONE',
  allocation: 'NA',
  ...overrides,
})

describe('enrollment helpers', () => {
  it('flags implausible enrollment outliers', () => {
    expect(isEnrollmentOutlier(10_000_000)).toBe(true)
    expect(isEnrollmentOutlier(99_999_999)).toBe(true)
    expect(isEnrollmentOutlier(99_999)).toBe(true)
    expect(isEnrollmentOutlier(999_999)).toBe(true)
    expect(isEnrollmentOutlier(9_999)).toBe(false)
    expect(isEnrollmentOutlier(9_999_998)).toBe(false)
    expect(isEnrollmentOutlier(null)).toBe(false)
    expect(isEnrollmentOutlier(NaN)).toBe(false)
  })

  it('returns valid enrollment or null', () => {
    expect(validEnrollment(250)).toBe(250)
    expect(validEnrollment(0)).toBeNull()
    expect(validEnrollment(-5)).toBeNull()
    expect(validEnrollment(null)).toBeNull()
    expect(validEnrollment(99_999)).toBeNull()
    expect(validEnrollment(10_000_000)).toBeNull()
  })

  it('maps enrollments into expected bin keys', () => {
    expect(ENROLLMENT_BINS).toHaveLength(10)
    expect(enrollmentBin(null)).toBe('na')
    expect(enrollmentBin(undefined)).toBe('na')
    expect(enrollmentBin(0)).toBe('na')
    expect(enrollmentBin(1)).toBe('0')
    expect(enrollmentBin(10)).toBe('0')
    expect(enrollmentBin(11)).toBe('1')
    expect(enrollmentBin(25)).toBe('1')
    expect(enrollmentBin(50)).toBe('2')
    expect(enrollmentBin(100)).toBe('3')
    expect(enrollmentBin(250)).toBe('4')
    expect(enrollmentBin(500)).toBe('5')
    expect(enrollmentBin(1000)).toBe('6')
    expect(enrollmentBin(5000)).toBe('7')
    expect(enrollmentBin(5001)).toBe('8')
    expect(enrollmentBin(10_000_000)).toBe('out')
    expect(enrollmentBin(99_999)).toBe('out')
  })
})

describe('filtering, sibling facet visibility, and independent condition vs text search', () => {
  const records = [
    makeRecord(),
    makeRecord({
      id: 'NCT00000002',
      title: 'AAV9 Gene Therapy for SMA',
      status: 'COMPLETED',
      phases: ['PHASE1', 'PHASE2'],
      sponsor: 'Novartis',
      sponsorClass: 'INDUSTRY',
      conditions: ['Spinal Muscular Atrophy'],
      interventions: ['Zolgensma'],
      enrollment: 35,
      startYear: 2019,
      countries: ['United States', 'Germany'],
      routes: ['Subcutaneous'],
      studyType: 'INTERVENTIONAL',
      sex: 'FEMALE',
    }),
    makeRecord({
      id: 'NCT00000003',
      title: 'Observational Registry in Glioma',
      status: 'ACTIVE_NOT_RECRUITING',
      phases: ['NA'],
      sponsor: 'NIH',
      sponsorClass: 'NIH',
      conditions: ['Glioma'],
      interventions: ['Pembrolizumab'],
      enrollment: null,
      startYear: null,
      countries: ['France'],
      routes: ['Oral'],
      studyType: 'OBSERVATIONAL',
      sex: 'MALE',
    }),
  ]

  it('detects active filters across all dimensions including condition and more-dimensions', () => {
    expect(Boolean(hasFilters(EMPTY_FILTERS))).toBe(false)
    expect(Boolean(hasFilters({ ...EMPTY_FILTERS, text: '   ' }))).toBe(false)
    expect(Boolean(hasFilters({ ...EMPTY_FILTERS, status: ['RECRUITING'] }))).toBe(true)
    expect(Boolean(hasFilters({ ...EMPTY_FILTERS, condition: ['Glioma'] }))).toBe(true)
    expect(Boolean(hasFilters({ ...EMPTY_FILTERS, route: ['Oral'] }))).toBe(true)
    expect(Boolean(hasFilters({ ...EMPTY_FILTERS, yearFrom: 2020 }))).toBe(true)
    expect(Boolean(hasFilters({ ...EMPTY_FILTERS, text: 'glioma' }))).toBe(true)
  })

  it('keeps condition facet completely independent from table text search', () => {
    const f = {
      ...EMPTY_FILTERS,
      condition: ['Diffuse Large B-Cell Lymphoma'],
      text: 'Memorial',
    }
    expect(applyFilters(records, f).map(r => r.id)).toEqual(['NCT00000001'])
    // Changing condition filter leaves text intact and vice versa
    const f2 = { ...f, condition: ['Glioma'] }
    expect(f2.text).toBe('Memorial')
    expect(applyFilters(records, f2)).toHaveLength(0)

    const f3 = { ...f, text: '' }
    expect(f3.condition).toEqual(['Diffuse Large B-Cell Lymphoma'])
    expect(applyFilters(records, f3).map(r => r.id)).toEqual(['NCT00000001'])
  })

  it('preserves sibling facet counts when a facet value is selected', () => {
    // Selecting COMPLETED should NOT hide RECRUITING or ACTIVE_NOT_RECRUITING siblings
    const activeFilters = { ...EMPTY_FILTERS, status: ['COMPLETED'] }
    const statusFacet = facet(records, activeFilters, ['status'], r => r.status)
    expect(statusFacet.get('COMPLETED')).toBe(1)
    expect(statusFacet.get('RECRUITING')).toBe(1)
    expect(statusFacet.get('ACTIVE_NOT_RECRUITING')).toBe(1)

    // Meanwhile, other facets (like country) DO reflect the COMPLETED status filter
    const countryFacet = facet(records, activeFilters, ['country'], r => r.countries)
    expect(countryFacet.get('Germany')).toBe(1)
    expect(countryFacet.get('United States')).toBe(1)
    expect(countryFacet.has('France')).toBe(false)

    // Sibling preservation also applies to More Dimensions via facetDimensionByGroup
    const routeFilters = { ...EMPTY_FILTERS, route: ['Subcutaneous'] }
    const routeBuckets = facetDimensionByGroup(records, routeFilters, 'route')
    expect(Object.keys(routeBuckets).sort()).toEqual(['Intravenous', 'Oral', 'Subcutaneous'])
  })

  it('matches text case-insensitively across id, title, sponsor, conditions, and interventions', () => {
    expect(matchesText(records[0], '')).toBe(true)
    expect(matchesText(records[0], 'nct00000001')).toBe(true)
    expect(matchesText(records[0], 'lymphoma')).toBe(true)
    expect(matchesText(records[0], 'sloan kettering')).toBe(true)
    expect(matchesText(records[0], 'non-hodgkin')).toBe(true)
    expect(matchesText(records[1], 'zolgensma')).toBe(true)
    expect(matchesText(records[0], 'glioma')).toBe(false)
  })

  it('evaluates all filter dimensions including wired more-dimensions and supports skip', () => {
    const f = {
      ...EMPTY_FILTERS,
      status: ['COMPLETED'],
      phase: ['PHASE1'],
      cls: ['INDUSTRY'],
      country: ['Germany'],
      sponsor: ['Novartis'],
      condition: ['Spinal Muscular Atrophy'],
      intervention: ['Zolgensma'],
      route: ['Subcutaneous'],
      studyType: ['INTERVENTIONAL'],
      sex: ['FEMALE'],
      enr: ['2'],
      yearFrom: 2018,
      yearTo: 2020,
      text: 'aav9',
    }
    expect(passes(records[1], f)).toBe(true)
    expect(passes(records[0], f)).toBe(false)
    expect(passes(records[2], { ...EMPTY_FILTERS, yearFrom: 2010 })).toBe(false)
    expect(passes(records[0], { ...EMPTY_FILTERS, status: ['COMPLETED'] }, ['status'])).toBe(true)
  })

  it('keeps filters isolated per search tab', () => {
    let byTab = {}
    byTab = updateTabFilters(byTab, 1, { status: ['RECRUITING'], condition: ['Glioma'] })
    byTab = updateTabFilters(byTab, 2, { phase: ['PHASE3'], text: 'novartis' })

    expect(getTabFilters(byTab, 1).status).toEqual(['RECRUITING'])
    expect(getTabFilters(byTab, 1).condition).toEqual(['Glioma'])
    expect(getTabFilters(byTab, 1).phase).toEqual([])
    expect(getTabFilters(byTab, 1).text).toBe('')

    expect(getTabFilters(byTab, 2).phase).toEqual(['PHASE3'])
    expect(getTabFilters(byTab, 2).text).toBe('novartis')
    expect(getTabFilters(byTab, 2).status).toEqual([])

    // Uninitialized tab safely returns EMPTY_FILTERS
    expect(getTabFilters(byTab, 99)).toEqual(EMPTY_FILTERS)
  })

  it('returns original array reference when no filters are active', () => {
    expect(applyFilters(records, EMPTY_FILTERS)).toBe(records)
    expect(applyFilters(records, { ...EMPTY_FILTERS, phase: ['PHASE2'] })).toHaveLength(2)
  })

  it('sorts topN by count descending then key ascending', () => {
    const counts = new Map([['Bravo', 2], ['Alpha', 2], ['Charlie', 5], ['Delta', 1]])
    expect(topN(counts, 3)).toEqual([['Charlie', 5], ['Alpha', 2], ['Bravo', 2]])
  })

  it('computes median ignoring non-finite values', () => {
    expect(median([])).toBeNull()
    expect(median([NaN, Infinity])).toBeNull()
    expect(median([30, 10, 20])).toBe(20)
    expect(median([40, 10, 30, 20])).toBe(25)
  })
})

describe('URL state serialization and search tokens', () => {
  it('parses and formats search tokens and keys', () => {
    expect(parseSearchToken('CAR-T')).toEqual({ field: 'intr', query: 'CAR-T' })
    expect(parseSearchToken('cond:glioma')).toEqual({ field: 'cond', query: 'glioma' })
    expect(parseSearchToken('term: iPSC ')).toEqual({ field: 'term', query: 'iPSC' })
    expect(parseSearchToken('intr:  ')).toEqual({ field: 'intr', query: 'intr:' })

    expect(searchToken({ field: 'intr', query: 'CAR-T' })).toBe('CAR-T')
    expect(searchToken({ field: 'cond', query: 'glioma' })).toBe('cond:glioma')
    expect(searchKey({ field: 'intr', query: ' CAR-T ' })).toBe('intr:car-t')
  })

  it('preserves literal scope prefixes and embedded line breaks in intervention queries', () => {
    const search = { field: 'intr', query: 'cond:literal\nquery' }
    expect(searchToken(search)).toBe('intr:cond:literal\nquery')
    expect(parseSearchToken(searchToken(search))).toEqual(search)
    expect(readUrlState('?status=RECRUITING&status=RECRUITING').filters.status).toEqual(['RECRUITING'])
  })

  it('round-trips single-search URL state including view, condition facet, filters, and sort', () => {
    const qs = buildUrlSearch({
      searches: [{ field: 'intr', query: 'CAR-T' }, { field: 'cond', query: 'glioma' }],
      tab: 0,
      view: 'geography',
      filters: {
        ...EMPTY_FILTERS,
        status: ['RECRUITING', 'ACTIVE_NOT_RECRUITING'],
        phase: ['PHASE2'],
        cls: ['INDUSTRY'],
        country: ['United States'],
        sponsor: ['Novartis'],
        condition: ['Melanoma'],
        enr: ['3'],
        yearFrom: 2018,
        yearTo: 2024,
        text: 'pediatric',
      },
      sort: 'enrollment',
      dir: 'asc',
    })
    const parsed = readUrlState(qs)
    expect(parsed.searches).toEqual([{ field: 'intr', query: 'CAR-T' }, { field: 'cond', query: 'glioma' }])
    expect(parsed.tab).toBe('0')
    expect(parsed.view).toBe('geography')
    expect(parsed.filters.status).toEqual(['RECRUITING', 'ACTIVE_NOT_RECRUITING'])
    expect(parsed.filters.condition).toEqual(['Melanoma'])
    expect(parsed.filters.text).toBe('pediatric')
    expect(parsed.sort).toBe('enrollment')
    expect(parsed.dir).toBe('asc')
  })

  it('preserves legacy compare URL format (/?q=pembrolizumab&q=nivolumab&t=compare)', () => {
    expect(buildUrlSearch({ searches: [], tab: null, filters: EMPTY_FILTERS, sort: null, dir: 'desc' })).toBe('')
    const qs = buildUrlSearch({
      searches: [{ field: 'intr', query: 'pembrolizumab' }, { field: 'intr', query: 'nivolumab' }],
      tab: 'compare',
      view: 'compare',
      filters: { ...EMPTY_FILTERS, status: ['RECRUITING'] },
      sort: 'start',
      dir: 'asc',
    })
    expect(qs).toBe('?q=pembrolizumab&q=nivolumab&t=compare')
    const parsed = readUrlState(qs)
    expect(parsed.view).toBe('compare')
    expect(parsed.tab).toBe('compare')
    expect(parsed.searches).toHaveLength(2)
  })

  it('validates 4-digit years, defaults dir to desc, and caps searches at 10', () => {
    const qs = '?' + Array.from({ length: 12 }, (_, i) => `q=drug${i}`).join('&') + '&from=20&to=2025&dir=invalid'
    const parsed = readUrlState(qs)
    expect(parsed.searches).toHaveLength(10)
    expect(parsed.filters.yearFrom).toBeNull()
    expect(parsed.filters.yearTo).toBe(2025)
    expect(parsed.dir).toBe('desc')
  })

  it('round-trips target scope tokens and lbl= target label filters', () => {
    expect(parseSearchToken('target:PD-1')).toEqual({ field: 'target', query: 'PD-1' })
    expect(searchToken({ field: 'target', query: 'PD-1' })).toBe('target:PD-1')
    expect(searchToken({ field: 'intr', query: 'target:literal' })).toBe('intr:target:literal')

    const qs = buildUrlSearch({
      searches: [{ field: 'target', query: 'PD-1' }],
      tab: 0,
      filters: { ...EMPTY_FILTERS, label: ['Targets', 'Measures only'] },
      sort: 'label',
      dir: 'asc',
    })
    expect(qs).toBe('?q=target%3APD-1&t=0&lbl=Targets&lbl=Measures+only&sort=label&dir=asc')
    const parsed = readUrlState(`${qs}&lbl=Targets&lbl=Bogus`)
    expect(parsed.searches).toEqual([{ field: 'target', query: 'PD-1' }])
    expect(parsed.filters.label).toEqual(['Targets', 'Measures only'])
    expect(hasFilters(parsed.filters)).toBeTruthy()
    expect(passes({ ...makeRecord(), target: { label: 'Targets' } }, parsed.filters)).toBe(true)
    expect(passes({ ...makeRecord(), target: { label: 'Unclear' } }, parsed.filters)).toBe(false)
  })
})
