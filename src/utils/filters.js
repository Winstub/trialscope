// Cross-filtering, sorting, faceting, per-tab filter management, and URL (de)serialisation.
import { SEARCH_FIELDS, statusGroup } from './api.js'
import { PHASE_ORDER, STATUS_ORDER } from './constants.js'
import { LABELS } from './target.js'

export const ENROLLMENT_BINS = [
  { key: '0',  label: '1–10',        min: 1,    max: 10 },
  { key: '1',  label: '11–25',       min: 11,   max: 25 },
  { key: '2',  label: '26–50',       min: 26,   max: 50 },
  { key: '3',  label: '51–100',      min: 51,   max: 100 },
  { key: '4',  label: '101–250',     min: 101,  max: 250 },
  { key: '5',  label: '251–500',     min: 251,  max: 500 },
  { key: '6',  label: '501–1,000',   min: 501,  max: 1000 },
  { key: '7',  label: '1,001–5,000', min: 1001, max: 5000 },
  { key: '8',  label: '> 5,000',     min: 5001, max: Infinity },
  { key: 'na', label: 'Not reported', min: null, max: null },
]

export const NAV_VIEWS = ['overview', 'geography', 'trials', 'compare']

/** Implausible enrollment (>= 10M, or all-nines placeholders such as 99,999,999). */
export function isEnrollmentOutlier(n) {
  return Number.isFinite(n) && (n >= 10_000_000 || (n >= 99_999 && /^9+$/.test(String(n))))
}

/** Enrollment safe to aggregate, or null. */
export const validEnrollment = n => (Number.isFinite(n) && n > 0 && !isEnrollmentOutlier(n) ? n : null)

export function enrollmentBin(n) {
  if (isEnrollmentOutlier(n)) return 'out'
  if (n === null || n === undefined || n <= 0) return 'na'
  return ENROLLMENT_BINS.find(b => b.min !== null && n >= b.min && n <= b.max)?.key ?? 'na'
}

/** Toggle a single value inside an array filter without mutating it. */
export function toggleIn(arr, key) {
  return arr.includes(key) ? arr.filter(x => x !== key) : [...arr, key]
}

/** @type {import('./types.js').DashboardFilters} */
export const EMPTY_FILTERS = {
  status: [],
  phase: [],
  cls: [],
  country: [],
  sponsor: [],
  condition: [],
  intervention: [],
  enr: [],
  label: [],
  route: [],
  interventionType: [],
  studyType: [],
  purpose: [],
  ageGroup: [],
  sex: [],
  masking: [],
  allocation: [],
  yearFrom: null,
  yearTo: null,
  text: '',
}

export function normalizeFilters(f = {}) {
  return {
    ...EMPTY_FILTERS,
    ...f,
    status: f.status ?? [],
    phase: f.phase ?? [],
    cls: f.cls ?? [],
    country: f.country ?? [],
    sponsor: f.sponsor ?? [],
    condition: f.condition ?? [],
    intervention: f.intervention ?? [],
    enr: f.enr ?? [],
    label: f.label ?? [],
    route: f.route ?? [],
    interventionType: f.interventionType ?? [],
    studyType: f.studyType ?? [],
    purpose: f.purpose ?? [],
    ageGroup: f.ageGroup ?? [],
    sex: f.sex ?? [],
    masking: f.masking ?? [],
    allocation: f.allocation ?? [],
    yearFrom: f.yearFrom ?? null,
    yearTo: f.yearTo ?? null,
    text: f.text ?? '',
  }
}

export function hasFilters(f) {
  if (!f) return false
  return Boolean(
    f.status?.length ||
    f.phase?.length ||
    f.cls?.length ||
    f.country?.length ||
    f.sponsor?.length ||
    f.condition?.length ||
    f.intervention?.length ||
    f.enr?.length ||
    f.label?.length ||
    f.route?.length ||
    f.interventionType?.length ||
    f.studyType?.length ||
    f.purpose?.length ||
    f.ageGroup?.length ||
    f.sex?.length ||
    f.masking?.length ||
    f.allocation?.length ||
    f.yearFrom !== null ||
    f.yearTo !== null ||
    (f.text ?? '').trim() !== '',
  )
}

export function matchesText(r, text) {
  const t = (text ?? '').trim().toLowerCase()
  if (!t) return true
  return (
    r.id.toLowerCase().includes(t) ||
    r.title.toLowerCase().includes(t) ||
    r.sponsor.toLowerCase().includes(t) ||
    r.conditions.some(c => c.toLowerCase().includes(t)) ||
    (r.interventions ?? []).some(iv => iv.toLowerCase().includes(t))
  )
}

/** True if record passes every active filter, except dimensions listed in `skip`. */
export function passes(r, f, skip = []) {
  if (!f) return true
  if (!skip.includes('status')           && f.status?.length           && !f.status.includes(r.status)) return false
  if (!skip.includes('phase')            && f.phase?.length            && !r.phases.some(p => f.phase.includes(p))) return false
  if (!skip.includes('cls')              && f.cls?.length              && !f.cls.includes(r.sponsorClass)) return false
  if (!skip.includes('country')          && f.country?.length          && !r.countries.some(c => f.country.includes(c))) return false
  if (!skip.includes('sponsor')          && f.sponsor?.length          && !f.sponsor.includes(r.sponsor)) return false
  if (!skip.includes('condition')        && f.condition?.length        && !r.conditions.some(c => f.condition.includes(c.trim()))) return false
  if (!skip.includes('intervention')     && f.intervention?.length     && !(r.interventions ?? []).some(iv => f.intervention.includes(iv))) return false
  if (!skip.includes('enr')              && f.enr?.length              && !f.enr.includes(enrollmentBin(r.enrollment))) return false
  if (!skip.includes('label')            && f.label?.length            && !f.label.includes(r.target?.label)) return false
  if (!skip.includes('route')            && f.route?.length            && !(r.routes ?? []).some(x => f.route.includes(x))) return false
  if (!skip.includes('interventionType') && f.interventionType?.length) {
    const types = r.interventionTypes?.length ? r.interventionTypes : ['OTHER']
    if (!types.some(t => f.interventionType.includes(t))) return false
  }
  if (!skip.includes('studyType')        && f.studyType?.length        && !f.studyType.includes(r.studyType)) return false
  if (!skip.includes('purpose')          && f.purpose?.length          && !f.purpose.includes(r.purpose)) return false
  if (!skip.includes('ageGroup')         && f.ageGroup?.length) {
    const ages = r.ages?.length ? r.ages : ['UNKNOWN']
    if (!ages.some(a => f.ageGroup.includes(a))) return false
  }
  if (!skip.includes('sex')              && f.sex?.length              && !f.sex.includes(r.sex)) return false
  if (!skip.includes('masking')          && f.masking?.length          && !f.masking.includes(r.masking)) return false
  if (!skip.includes('allocation')       && f.allocation?.length       && !f.allocation.includes(r.allocation)) return false
  if (!skip.includes('year') && (f.yearFrom !== null || f.yearTo !== null)) {
    if (r.startYear === null) return false
    if (f.yearFrom !== null && r.startYear < f.yearFrom) return false
    if (f.yearTo !== null && r.startYear > f.yearTo) return false
  }
  if (!skip.includes('text') && !matchesText(r, f.text)) return false
  return true
}

export function applyFilters(records, f) {
  return hasFilters(f) ? records.filter(r => passes(r, f)) : records
}

/** Count records per key (accessor may return an array), ignoring this facet's own filter so siblings remain visible. */
export function facet(records, f, skip, accessor) {
  const counts = new Map()
  for (const r of records) {
    if (!passes(r, f, skip)) continue
    const v = accessor(r)
    for (const k of (Array.isArray(v) ? v : [v])) {
      if (k === null || k === undefined || k === '') continue
      counts.set(k, (counts.get(k) ?? 0) + 1)
    }
  }
  return counts
}

const DIM_ACCESSORS = {
  route:            { skip: 'route',            get: r => r.routes },
  interventionType: { skip: 'interventionType', get: r => (r.interventionTypes?.length ? r.interventionTypes : ['OTHER']) },
  studyType:        { skip: 'studyType',        get: r => r.studyType },
  sponsorClass:     { skip: 'cls',              get: r => r.sponsorClass },
  primaryPurpose:   { skip: 'purpose',          get: r => r.purpose },
  ageGroup:         { skip: 'ageGroup',         get: r => (r.ages?.length ? r.ages : ['UNKNOWN']) },
  sex:              { skip: 'sex',              get: r => r.sex },
  masking:          { skip: 'masking',          get: r => r.masking },
  allocation:       { skip: 'allocation',       get: r => r.allocation },
}

/**
 * Compute sibling-preserving grouped counts ({ recruiting, active, no_longer }) for a single explorer dimension,
 * ignoring that dimension's own active filter so users can switch or multi-select sibling categories.
 */
export function facetDimensionByGroup(records, f, dimKey) {
  const spec = DIM_ACCESSORS[dimKey]
  if (!spec) return {}
  const bucket = {}
  for (const r of records) {
    if (!passes(r, f, [spec.skip])) continue
    const group = statusGroup(r.status)
    const val = spec.get(r)
    for (const k of (Array.isArray(val) ? val : [val])) {
      if (!k) continue
      if (!bucket[k]) bucket[k] = { recruiting: 0, active: 0, no_longer: 0 }
      bucket[k][group]++
    }
  }
  return bucket
}

/** Helper to read/update per-tab independent filters cleanly. */
export function getTabFilters(filtersByTab, tabKey) {
  if (tabKey === null || tabKey === undefined) return EMPTY_FILTERS
  return filtersByTab?.[tabKey] ?? EMPTY_FILTERS
}

export function updateTabFilters(filtersByTab, tabKey, updater) {
  if (tabKey === null || tabKey === undefined) return filtersByTab
  const current = getTabFilters(filtersByTab, tabKey)
  const next = typeof updater === 'function' ? updater(current) : { ...current, ...updater }
  return { ...filtersByTab, [tabKey]: normalizeFilters(next) }
}

export function topN(counts, n) {
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]))).slice(0, n)
}

export function median(values) {
  const v = values.filter(x => Number.isFinite(x)).sort((a, b) => a - b)
  if (!v.length) return null
  const m = v.length >> 1
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2
}

// ── Table sorting ────────────────────────────────────────────────────────────

export const NUMERIC_SORTS = ['enrollment', 'start', 'end']

const phaseRank = r => Math.max(...r.phases.map(p => PHASE_ORDER.indexOf(p)))

const SORTERS = {
  label:      r => { const i = LABELS.indexOf(r.target?.label); return i === -1 ? null : i },
  id:         r => r.id,
  title:      r => r.title.toLowerCase(),
  phase:      phaseRank,
  status:     r => STATUS_ORDER.indexOf(r.status),
  sponsor:    r => r.sponsor.toLowerCase(),
  enrollment: r => r.enrollment,
  start:      r => r.startTs,
  end:        r => r.endTs,
}

export function sortRows(rows, sort, dir) {
  if (!Object.hasOwn(SORTERS, sort)) return rows
  const get = SORTERS[sort]
  const m = dir === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => {
    const x = get(a)
    const y = get(b)
    const xn = x === null || x === undefined || Number.isNaN(x)
    const yn = y === null || y === undefined || Number.isNaN(y)
    if (xn || yn) return xn === yn ? 0 : xn ? 1 : -1
    return x < y ? -m : x > y ? m : 0
  })
}

// ── URL state ────────────────────────────────────────────────────────────────

export function parseSearchToken(token) {
  const m = /^(intr|cond|term|target):([\s\S]*)$/.exec(token)
  if (m && m[2].trim()) return { field: m[1], query: m[2].trim() }
  return { field: 'intr', query: token.trim() }
}

export function searchToken({ field, query }) {
  return field === 'intr' && !/^(intr|cond|term|target):/.test(query) ? query : `${field}:${query}`
}

export function searchKey({ field, query }) {
  return `${field}:${query.trim().toLowerCase()}`
}

const ARRAY_URL_PARAMS = [
  ['status', 'status'],
  ['phase', 'phase'],
  ['cls', 'cls'],
  ['country', 'country'],
  ['sponsor', 'sponsor'],
  ['condition', 'cond'],
  ['intervention', 'iv'],
  ['enr', 'enr'],
  ['route', 'route'],
  ['interventionType', 'itype'],
  ['studyType', 'stype'],
  ['purpose', 'purp'],
  ['ageGroup', 'age'],
  ['sex', 'sex'],
  ['masking', 'mask'],
  ['allocation', 'alloc'],
]

export function readUrlState(search = window.location.search) {
  const p = new URLSearchParams(search)
  const values = key => [...new Set(p.getAll(key))]
  const num = k => { const v = p.get(k); return v !== null && /^\d{4}$/.test(v) ? Number(v) : null }
  const searches = p.getAll('q').map(parseSearchToken).filter(s => s.query && SEARCH_FIELDS[s.field]).slice(0, 10)
  const rawView = p.get('v')
  const tab = p.get('t')
  const view = tab === 'compare'
    ? 'compare'
    : (NAV_VIEWS.includes(rawView) ? rawView : 'overview')

  const filters = {
    ...EMPTY_FILTERS,
    label: values('lbl').filter(l => LABELS.includes(l)),
    yearFrom: num('from'),
    yearTo: num('to'),
    text: p.get('tq') ?? '',
  }
  for (const [filterKey, paramKey] of ARRAY_URL_PARAMS) {
    filters[filterKey] = values(paramKey)
  }

  return {
    searches,
    tab,
    view,
    filters,
    sort: p.get('sort'),
    dir: p.get('dir') === 'asc' ? 'asc' : 'desc',
  }
}

export function buildUrlSearch({ searches, tab, view = 'overview', filters, sort, dir }) {
  const p = new URLSearchParams()
  searches.forEach(s => p.append('q', searchToken(s)))
  if (searches.length && tab !== null && tab !== undefined) p.set('t', String(tab))
  if (searches.length && tab !== 'compare') {
    if (view && view !== 'overview' && NAV_VIEWS.includes(view)) p.set('v', view)
    for (const [filterKey, paramKey] of ARRAY_URL_PARAMS) {
      ;(filters?.[filterKey] ?? []).forEach(v => p.append(paramKey, v))
    }
    ;(filters?.label ?? []).forEach(v => p.append('lbl', v))
    if (filters?.yearFrom !== null && filters?.yearFrom !== undefined) p.set('from', String(filters.yearFrom))
    if (filters?.yearTo !== null && filters?.yearTo !== undefined) p.set('to', String(filters.yearTo))
    if (filters?.text?.trim()) p.set('tq', filters.text.trim())
    if (sort) { p.set('sort', sort); p.set('dir', dir) }
  }
  const s = p.toString()
  return s ? `?${s}` : ''
}
