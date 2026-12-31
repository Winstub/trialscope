import { describe, it, expect, vi, afterEach } from 'vitest'
import {
  SEARCH_FIELDS,
  parseDate,
  formatDate,
  formatTimestamp,
  normalizeStudy,
  statusGroup,
  aggregateStudies,
  fetchAllStudies,
  FetchAbortedError,
} from '../api.js'

describe('date parsing and formatting', () => {
  it('parses full, partial, and invalid ClinicalTrials.gov dates', () => {
    expect(parseDate('2024-03-15')).toEqual({
      year: 2024, month: 3, day: 15, ts: Date.UTC(2024, 2, 15), raw: '2024-03-15',
    })
    expect(parseDate('2024-03')).toEqual({
      year: 2024, month: 3, day: null, ts: Date.UTC(2024, 2, 1), raw: '2024-03',
    })
    expect(parseDate(' 2024 ')).toEqual({
      year: 2024, month: null, day: null, ts: Date.UTC(2024, 0, 1), raw: '2024',
    })
    expect(parseDate('1899-01-01')).toBeNull()
    expect(parseDate('2201-01-01')).toBeNull()
    expect(parseDate('2024-13-01')).toBeNull()
    expect(parseDate('2024-01-32')).toBeNull()
    expect(parseDate('not-a-date')).toBeNull()
    expect(parseDate(null)).toBeNull()
  })

  it('formats dates and timestamps consistently', () => {
    expect(formatDate('2024-03-15')).toBe('Mar 15, 2024')
    expect(formatDate('2024-03')).toBe('Mar 2024')
    expect(formatDate('2024')).toBe('2024')
    expect(formatDate(null)).toBe('—')
    expect(formatDate('invalid')).toBe('—')
    expect(formatTimestamp(null)).toBe('—')
    expect(formatTimestamp('not-a-ts')).toBe('—')
    expect(formatTimestamp('2026-06-15T14:30:00.000Z')).toContain('2026')
  })
})

describe('normalizeStudy and ROA extraction', () => {
  it('normalizes a full API v2 study payload', () => {
    const raw = {
      protocolSection: {
        identificationModule: { nctId: 'NCT12345678', briefTitle: 'Study A' },
        statusModule: {
          overallStatus: 'RECRUITING',
          startDateStruct: { date: '2023-06' },
          primaryCompletionDateStruct: { date: '2025-11' },
          completionDateStruct: { date: '2026-12-01' },
          lastUpdatePostDateStruct: { date: '2025-01-10' },
        },
        designModule: {
          studyType: 'INTERVENTIONAL',
          phases: ['PHASE1', 'PHASE2'],
          enrollmentInfo: { count: 80, type: 'ESTIMATED' },
          designInfo: {
            primaryPurpose: 'TREATMENT',
            allocation: 'RANDOMIZED',
            maskingInfo: { masking: 'DOUBLE' },
          },
        },
        armsInterventionsModule: {
          interventions: [
            { type: 'BIOLOGICAL', name: 'CAR-T', description: 'Single IV infusion over 30 minutes' },
            { type: 'DRUG', name: 'Fludarabine', description: 'Oral tablet daily' },
            { type: 'DRUG', name: 'Cyclophosphamide', description: 'Intratumoral injection' },
          ],
        },
        eligibilityModule: {
          stdAges: ['ADULT', 'OLDER_ADULT'],
          minimumAge: '18 Years',
          maximumAge: '75 Years',
          healthyVolunteers: false,
          sex: 'ALL',
        },
        sponsorCollaboratorsModule: { leadSponsor: { name: '  Acme Bio  ', class: 'INDUSTRY' } },
        conditionsModule: { conditions: ['Melanoma'] },
        contactsLocationsModule: {
          locations: [{ country: 'United States' }, { country: 'United States' }, { country: 'France' }, {}],
        },
      },
    }

    expect(normalizeStudy(raw)).toEqual({
      id: 'NCT12345678',
      title: 'Study A',
      status: 'RECRUITING',
      phases: ['PHASE1', 'PHASE2'],
      sponsor: 'Acme Bio',
      sponsorClass: 'INDUSTRY',
      conditions: ['Melanoma'],
      interventions: ['CAR-T', 'Fludarabine', 'Cyclophosphamide'],
      enrollment: 80,
      enrollmentType: 'ESTIMATED',
      startDate: '2023-06',
      startTs: Date.UTC(2023, 5, 1),
      startYear: 2023,
      primaryCompletionDate: '2025-11',
      endDate: '2026-12-01',
      endTs: Date.UTC(2026, 11, 1),
      lastUpdateDate: '2025-01-10',
      countries: ['United States', 'France'],
      routes: ['Intravenous', 'Oral', 'Intratumoral'],
      interventionTypes: ['BIOLOGICAL', 'DRUG'],
      studyType: 'INTERVENTIONAL',
      purpose: 'TREATMENT',
      ages: ['ADULT', 'OLDER_ADULT'],
      minAge: '18 Years',
      maxAge: '75 Years',
      healthyVolunteers: false,
      sex: 'ALL',
      masking: 'DOUBLE',
      allocation: 'RANDOMIZED',
    })
  })

  it('fills defaults for minimal/empty study objects', () => {
    expect(normalizeStudy({})).toEqual({
      id: '',
      title: '(untitled)',
      status: 'UNKNOWN',
      phases: ['NA'],
      sponsor: 'Unknown sponsor',
      sponsorClass: 'UNKNOWN',
      conditions: [],
      interventions: [],
      enrollment: null,
      enrollmentType: null,
      startDate: null,
      startTs: null,
      startYear: null,
      primaryCompletionDate: null,
      endDate: null,
      endTs: null,
      lastUpdateDate: null,
      countries: [],
      routes: ['Not Specified'],
      interventionTypes: [],
      studyType: 'UNKNOWN',
      purpose: 'UNKNOWN',
      ages: [],
      minAge: null,
      maxAge: null,
      healthyVolunteers: null,
      sex: 'ALL',
      masking: 'UNKNOWN',
      allocation: 'UNKNOWN',
    })
  })
})

describe('statusGroup and aggregateStudies', () => {
  it('classifies statuses into recruiting, active, and no_longer', () => {
    expect(statusGroup('RECRUITING')).toBe('recruiting')
    expect(statusGroup('NOT_YET_RECRUITING')).toBe('recruiting')
    expect(statusGroup('ENROLLING_BY_INVITATION')).toBe('recruiting')
    expect(statusGroup('AVAILABLE')).toBe('recruiting')
    expect(statusGroup('ACTIVE_NOT_RECRUITING')).toBe('active')
    expect(statusGroup('COMPLETED')).toBe('no_longer')
    expect(statusGroup('TERMINATED')).toBe('no_longer')
    expect(statusGroup('UNKNOWN')).toBe('no_longer')
  })

  it('aggregates counts, phase-status matrix, timeline, and dimensions', () => {
    const r1 = normalizeStudy({
      protocolSection: {
        identificationModule: { nctId: 'NCT1' },
        statusModule: { overallStatus: 'RECRUITING', startDateStruct: { date: '2023-01-01' } },
        designModule: { phases: ['PHASE1', 'PHASE2'], studyType: 'INTERVENTIONAL' },
        sponsorCollaboratorsModule: { leadSponsor: { name: 'Sponsor A', class: 'INDUSTRY' } },
        armsInterventionsModule: { interventions: [{ type: 'DRUG', description: 'subcutaneous injection' }] },
        eligibilityModule: { stdAges: ['ADULT'], sex: 'FEMALE' },
      },
    })
    const r2 = normalizeStudy({
      protocolSection: {
        identificationModule: { nctId: 'NCT2' },
        statusModule: { overallStatus: 'COMPLETED' },
        designModule: { phases: [] },
      },
    })

    const stats = aggregateStudies([r1, r2])
    expect(stats.total).toBe(2)
    expect(stats.statusCounts).toEqual({ RECRUITING: 1, COMPLETED: 1 })
    expect(stats.phaseStatusMatrix).toEqual({
      PHASE1: { RECRUITING: 1 },
      PHASE2: { RECRUITING: 1 },
      NA: { COMPLETED: 1 },
    })
    expect(stats.timelineByYear).toEqual({
      '2023': { recruiting: 1, active: 0, no_longer: 0 },
      __no_date__: { recruiting: 0, active: 0, no_longer: 1 },
    })
    expect(stats.dimByGroup.route.Subcutaneous).toEqual({ recruiting: 1, active: 0, no_longer: 0 })
    expect(stats.dimByGroup.route['Not Specified']).toEqual({ recruiting: 0, active: 0, no_longer: 1 })
    expect(stats.dimByGroup.interventionType.OTHER).toEqual({ recruiting: 0, active: 0, no_longer: 1 })
    expect(stats.dimByGroup.ageGroup.UNKNOWN).toEqual({ recruiting: 0, active: 0, no_longer: 1 })
  })
})

describe('fetchAllStudies query building, progressive streaming, and pagination (offline)', () => {
  const originalFetch = globalThis.fetch
  afterEach(() => {
    globalThis.fetch = originalFetch
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('exposes the three search fields with expected API params', () => {
    expect(SEARCH_FIELDS.intr.param).toBe('query.intr')
    expect(SEARCH_FIELDS.cond.param).toBe('query.cond')
    expect(SEARCH_FIELDS.term.param).toBe('query.term')
  })

  it('builds API v2 query params, paginates, streams via onPage, and de-dupes by NCT ID', async () => {
    const urls = []
    globalThis.fetch = vi.fn(async (url) => {
      urls.push(url)
      if (urls.length === 1) {
        return {
          ok: true,
          json: async () => ({
            totalCount: 2,
            nextPageToken: 'tok2',
            studies: [
              { protocolSection: { identificationModule: { nctId: 'NCT001', briefTitle: 'First' } } },
            ],
          }),
        }
      }
      return {
        ok: true,
        json: async () => ({
          studies: [
            { protocolSection: { identificationModule: { nctId: 'NCT001', briefTitle: 'First Updated' } } },
            { protocolSection: { identificationModule: { nctId: 'NCT002', briefTitle: 'Second' } } },
          ],
        }),
      }
    })

    const progress = []
    const pages = []
    const res = await fetchAllStudies('glioma', {
      field: 'cond',
      onProgress: p => progress.push(p),
      onPage: p => pages.push(p),
    })

    expect(urls).toHaveLength(2)
    const u1 = new URL(urls[0])
    expect(u1.origin + u1.pathname).toBe('https://clinicaltrials.gov/api/v2/studies')
    expect(u1.searchParams.get('query.cond')).toBe('glioma')
    expect(u1.searchParams.get('pageSize')).toBe('1000')
    expect(u1.searchParams.get('countTotal')).toBe('true')
    expect(u1.searchParams.get('fields')).toContain('PrimaryCompletionDate')
    expect(u1.searchParams.get('fields')).toContain('LastUpdatePostDate')
    expect(u1.searchParams.get('pageToken')).toBeNull()

    const u2 = new URL(urls[1])
    expect(u2.searchParams.get('pageToken')).toBe('tok2')

    expect(res.totalCount).toBe(2)
    expect(res.truncated).toBe(false)
    expect(res.incomplete).toBeNull()
    expect(typeof res.retrievedAt).toBe('string')
    expect(res.records.map(r => r.id)).toEqual(['NCT001', 'NCT002'])
    expect(res.records[0].title).toBe('First Updated')
    expect(pages).toHaveLength(1)
    expect(pages[0].records.map(r => r.id)).toEqual(['NCT001'])
    expect(progress).toEqual([
      { loaded: 1, total: 2, page: 1 },
      { loaded: 2, total: 2, page: 2 },
    ])
  })

  it('honors Retry-After and returns partial results when a later page fails', async () => {
    vi.useFakeTimers()
    const record = { protocolSection: { identificationModule: { nctId: 'NCT001' } } }
    globalThis.fetch = vi.fn()
      .mockResolvedValueOnce(new Response('', { status: 429, headers: { 'Retry-After': '2' } }))
      .mockResolvedValueOnce(Response.json({ totalCount: 2, nextPageToken: 'next', studies: [record] }))
      .mockResolvedValueOnce(new Response('invalid page', { status: 400 }))
    const onProgress = vi.fn()
    const request = fetchAllStudies('A & B', { field: 'term', onProgress })
    await vi.advanceTimersByTimeAsync(1999)
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(onProgress).toHaveBeenCalledWith({
      loaded: 0, total: 0, page: 0, retry: { attempt: 1, waitMs: 2000 },
    })
    await vi.advanceTimersByTimeAsync(1)
    const result = await request
    expect(fetch).toHaveBeenCalledTimes(3)
    expect(new URL(fetch.mock.calls[1][0]).searchParams.get('query.term')).toBe('A & B')
    expect(result.records.map(r => r.id)).toEqual(['NCT001'])
    expect(result.totalCount).toBe(2)
    expect(result.truncated).toBe(false)
    expect(result.incomplete).toContain('invalid page')
  })

  it('stops after twenty pages when the API still has a next page', async () => {
    globalThis.fetch = vi.fn(async () => Response.json({ totalCount: 20_001, nextPageToken: 'next' }))
    const result = await fetchAllStudies('CAR-T')
    expect(fetch).toHaveBeenCalledTimes(20)
    expect(new URL(fetch.mock.calls[0][0]).searchParams.get('query.intr')).toBe('CAR-T')
    expect(result.records).toEqual([])
    expect(result.totalCount).toBe(20_001)
    expect(result.truncated).toBe(true)
    expect(result.incomplete).toBeNull()
  })

  it('throws FetchAbortedError when signal is already aborted', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Unexpected fetch during abort test'))
    const controller = new AbortController()
    controller.abort()
    await expect(fetchAllStudies('CAR-T', { signal: controller.signal })).rejects.toBeInstanceOf(FetchAbortedError)
    expect(fetch).not.toHaveBeenCalled()
  })
})
