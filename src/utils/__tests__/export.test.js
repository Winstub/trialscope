import { describe, it, expect } from 'vitest'
import { toCsv } from '../export.js'
import { sortRows } from '../filters.js'

const sampleRows = [
  {
    id: 'NCT00000002',
    title: 'Beta, "Trial"',
    status: 'COMPLETED',
    phases: ['PHASE1', 'PHASE2'],
    sponsor: '=EvilCorp',
    sponsorClass: 'INDUSTRY',
    conditions: ['Lymphoma', 'Leukemia'],
    enrollment: 50,
    enrollmentType: 'ACTUAL',
    startDate: '2020-01',
    startTs: Date.UTC(2020, 0, 1),
    endDate: '2024-06-01',
    endTs: Date.UTC(2024, 5, 1),
    countries: ['United States', 'France'],
    interventionTypes: ['DRUG'],
    routes: ['Intravenous'],
    _search: 'CAR-T',
  },
  {
    id: 'NCT00000001',
    title: 'Alpha Trial',
    status: 'RECRUITING',
    phases: ['PHASE3'],
    sponsor: 'Academic Med',
    sponsorClass: 'OTHER',
    conditions: ['Glioma'],
    enrollment: null,
    enrollmentType: null,
    startDate: null,
    startTs: null,
    endDate: null,
    endTs: null,
    countries: [],
    interventionTypes: [],
    routes: ['Not Specified'],
    _search: 'NK cell',
  },
]

describe('toCsv', () => {
  it('exports single-search rows with exact headers, CRLF, and escaping', () => {
    const csv = toCsv(sampleRows, false)
    const lines = csv.split('\r\n')
    expect(lines).toHaveLength(3)
    expect(lines[0]).toBe(
      'NCT ID,URL,Title,Status,Phase,Lead sponsor,Sponsor class,Conditions,Enrollment,Enrollment type,Start date,Completion date,Countries,Intervention types,Routes',
    )
    expect(lines[1]).toBe(
      'NCT00000002,https://clinicaltrials.gov/study/NCT00000002,"Beta, ""Trial""",COMPLETED,PHASE1|PHASE2,\'=EvilCorp,INDUSTRY,Lymphoma; Leukemia,50,ACTUAL,2020-01,2024-06-01,United States; France,DRUG,Intravenous',
    )
  })

  it('prepends Search column when exporting comparison rows', () => {
    const csv = toCsv(sampleRows, true)
    const lines = csv.split('\r\n')
    expect(lines[0].startsWith('Search,NCT ID,URL,')).toBe(true)
    expect(lines[1].startsWith('CAR-T,NCT00000002,')).toBe(true)
    expect(lines[2].startsWith('NK cell,NCT00000001,')).toBe(true)
  })
})

describe('sortRows', () => {
  it('sorts by numeric/string columns and always places missing values last', () => {
    expect(sortRows(sampleRows, 'title', 'asc').map(r => r.id)).toEqual(['NCT00000001', 'NCT00000002'])
    expect(sortRows(sampleRows, 'enrollment', 'asc').map(r => r.id)).toEqual(['NCT00000002', 'NCT00000001'])
    expect(sortRows(sampleRows, 'enrollment', 'desc').map(r => r.id)).toEqual(['NCT00000002', 'NCT00000001'])
    expect(sortRows(sampleRows, 'phase', 'desc').map(r => r.id)).toEqual(['NCT00000001', 'NCT00000002'])
    expect(sortRows(sampleRows, null, 'asc')).toBe(sampleRows)
    expect(sortRows(sampleRows, 'constructor', 'asc')).toBe(sampleRows)
  })
})
