import {
  OPEN_STATUSES,
  STATUS_COLORS,
  STATUS_GROUP_COLORS,
  PHASE_COLORS,
  SPONSOR_CLASS_COLORS,
  ROUTE_COLORS,
  INTERVENTION_TYPE_COLORS,
  STUDY_TYPE_COLORS,
  PRIMARY_PURPOSE_COLORS,
  AGE_GROUP_COLORS,
  SEX_COLORS,
  MASKING_COLORS,
  ALLOCATION_COLORS,
  SEARCH_COLORS,
} from './tokens.js'

export { OPEN_STATUSES, SEARCH_COLORS }

export const STATUS_CONFIG = {
  NOT_YET_RECRUITING:        { label: 'Not Yet Recruiting',          color: STATUS_COLORS.NOT_YET_RECRUITING,        group: 'recruiting' },
  RECRUITING:                { label: 'Recruiting',                  color: STATUS_COLORS.RECRUITING,                group: 'recruiting' },
  ENROLLING_BY_INVITATION:   { label: 'Enrolling by Invitation',     color: STATUS_COLORS.ENROLLING_BY_INVITATION,   group: 'recruiting' },
  ACTIVE_NOT_RECRUITING:     { label: 'Active, Not Recruiting',      color: STATUS_COLORS.ACTIVE_NOT_RECRUITING,     group: 'active' },
  COMPLETED:                 { label: 'Completed',                   color: STATUS_COLORS.COMPLETED,                 group: 'no_longer' },
  TERMINATED:                { label: 'Terminated',                  color: STATUS_COLORS.TERMINATED,                group: 'no_longer' },
  SUSPENDED:                 { label: 'Suspended',                   color: STATUS_COLORS.SUSPENDED,                 group: 'no_longer' },
  WITHDRAWN:                 { label: 'Withdrawn',                   color: STATUS_COLORS.WITHDRAWN,                 group: 'no_longer' },
  UNKNOWN:                   { label: 'Unknown',                     color: STATUS_COLORS.UNKNOWN,                   group: 'no_longer' },
  AVAILABLE:                 { label: 'Available (Expanded Access)', color: STATUS_COLORS.AVAILABLE,                 group: 'recruiting' },
  APPROVED_FOR_MARKETING:    { label: 'Approved for Marketing',      color: STATUS_COLORS.APPROVED_FOR_MARKETING,    group: 'no_longer' },
  WITHHELD:                  { label: 'Withheld',                    color: STATUS_COLORS.WITHHELD,                  group: 'no_longer' },
  NO_LONGER_AVAILABLE:       { label: 'No Longer Available',         color: STATUS_COLORS.NO_LONGER_AVAILABLE,       group: 'no_longer' },
  TEMPORARILY_NOT_AVAILABLE: { label: 'Temporarily Not Available',   color: STATUS_COLORS.TEMPORARILY_NOT_AVAILABLE, group: 'no_longer' },
}

export const STATUS_GROUP_CONFIG = {
  recruiting: {
    label: 'Overall Recruiting',
    shortLabel: 'Open to enrollment',
    sublabel: 'Not Yet + Recruiting + Enrolling by Invitation',
    color: STATUS_GROUP_COLORS.recruiting,
    bg: 'bg-emerald-50',
    border: 'border-emerald-200',
    text: 'text-emerald-900',
    badge: 'bg-emerald-100 text-emerald-900',
    statuses: OPEN_STATUSES,
  },
  active: {
    label: 'Active, Not Recruiting',
    shortLabel: 'Active, not recruiting',
    sublabel: 'Enrollment closed; study ongoing',
    color: STATUS_GROUP_COLORS.active,
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    text: 'text-blue-900',
    badge: 'bg-blue-100 text-blue-900',
    statuses: ['ACTIVE_NOT_RECRUITING'],
  },
  no_longer: {
    label: 'No Longer Recruiting',
    shortLabel: 'Completed / closed',
    sublabel: 'Completed + Terminated + Suspended + Withdrawn + Unknown',
    color: STATUS_GROUP_COLORS.no_longer,
    bg: 'bg-slate-100',
    border: 'border-slate-200',
    text: 'text-slate-800',
    badge: 'bg-slate-100 text-slate-800',
    statuses: [
      'COMPLETED', 'TERMINATED', 'SUSPENDED', 'WITHDRAWN', 'UNKNOWN',
      'NO_LONGER_AVAILABLE', 'TEMPORARILY_NOT_AVAILABLE', 'APPROVED_FOR_MARKETING', 'WITHHELD',
    ],
  },
}

export const STATUS_GROUP_ORDER = ['recruiting', 'active', 'no_longer']

export const GROUP_FILTERS = [
  { key: 'all',        label: 'All Studies',        keys: STATUS_GROUP_ORDER },
  { key: 'recruiting', label: 'Overall Recruiting', keys: ['recruiting'] },
  { key: 'active',     label: 'Active, Not Rec.',   keys: ['active'] },
  { key: 'no_longer',  label: 'No Longer Rec.',     keys: ['no_longer'] },
]

export const GROUP_FILTER_KEYS = Object.fromEntries(GROUP_FILTERS.map(f => [f.key, f.keys]))

export const PHASE_CONFIG = {
  EARLY_PHASE1: { label: 'Early Phase 1',  shortLabel: 'Early Ph 1', color: PHASE_COLORS.EARLY_PHASE1, order: 0 },
  PHASE1:       { label: 'Phase 1',        shortLabel: 'Phase 1',    color: PHASE_COLORS.PHASE1,       order: 1 },
  PHASE2:       { label: 'Phase 2',        shortLabel: 'Phase 2',    color: PHASE_COLORS.PHASE2,       order: 2 },
  PHASE3:       { label: 'Phase 3',        shortLabel: 'Phase 3',    color: PHASE_COLORS.PHASE3,       order: 3 },
  PHASE4:       { label: 'Phase 4',        shortLabel: 'Phase 4',    color: PHASE_COLORS.PHASE4,       order: 4 },
  NA:           { label: 'Not Applicable', shortLabel: 'N/A',        color: PHASE_COLORS.NA,           order: 5 },
}

export const PHASE_ORDER = ['EARLY_PHASE1', 'PHASE1', 'PHASE2', 'PHASE3', 'PHASE4', 'NA']

export const STATUS_ORDER = [
  'NOT_YET_RECRUITING', 'RECRUITING', 'ENROLLING_BY_INVITATION', 'AVAILABLE',
  'ACTIVE_NOT_RECRUITING',
  'COMPLETED', 'TERMINATED', 'SUSPENDED', 'WITHDRAWN', 'UNKNOWN',
  'NO_LONGER_AVAILABLE', 'TEMPORARILY_NOT_AVAILABLE', 'APPROVED_FOR_MARKETING', 'WITHHELD',
]

// Keys treated as unclassified across dimension charts (sorted last & muted)
export const UNKNOWN_KEYS = new Set(['UNKNOWN', 'Unknown', 'Not Specified', 'NA', 'N/A'])

// ─── Dimensions Explorer config ───────────────────────────────────────────────
// Each entry drives GroupedDimensionChart & ComparisonDimensionChart.
// Keys in `labels` and `colors` match raw values from aggregateStudies → dimByGroup.

export const DIMENSION_CONFIG = {
  phase: {
    title: 'Trial Phase',
    description: 'Clinical development stage (multi-phase trials counted in each)',
    order: PHASE_ORDER,
    labels: Object.fromEntries(PHASE_ORDER.map(k => [k, PHASE_CONFIG[k].label])),
    colors: PHASE_COLORS,
  },
  route: {
    title: 'Route of Administration',
    description: 'Keyword-extracted from intervention descriptions',
    unknownKey: 'Not Specified',
    labels: {
      'Intravenous': 'Intravenous', 'Subcutaneous': 'Subcutaneous', 'Oral': 'Oral',
      'Intratumoral': 'Intratumoral', 'Intramuscular': 'Intramuscular', 'Inhalation': 'Inhalation',
      'Intranasal': 'Intranasal', 'Intrathecal': 'Intrathecal', 'Intraperitoneal': 'Intraperitoneal',
      'Topical/Transdermal': 'Topical / Transdermal', 'Intravitreal': 'Intravitreal',
      'Intravesical': 'Intravesical', 'Sublingual': 'Sublingual', 'Ophthalmic': 'Ophthalmic',
      'Injection (unspec.)': 'Injection (unspec.)', 'Not Specified': 'Not Specified',
    },
    colors: ROUTE_COLORS,
  },
  interventionType: {
    title: 'Intervention Type',
    description: 'Biological agent, device, drug, procedure, and more',
    labels: {
      DRUG: 'Drug', BIOLOGICAL: 'Biological', DEVICE: 'Device',
      PROCEDURE: 'Procedure / Surgery', BEHAVIORAL: 'Behavioral', GENETIC: 'Genetic',
      DIETARY_SUPPLEMENT: 'Dietary Supplement', COMBINATION_PRODUCT: 'Combination Product',
      DIAGNOSTIC_TEST: 'Diagnostic Test', RADIATION: 'Radiation', OTHER: 'Other',
    },
    colors: INTERVENTION_TYPE_COLORS,
  },
  studyType: {
    title: 'Study Type',
    description: 'Interventional, observational, or expanded access',
    order: ['INTERVENTIONAL', 'OBSERVATIONAL', 'EXPANDED_ACCESS'],
    labels: { INTERVENTIONAL: 'Interventional', OBSERVATIONAL: 'Observational', EXPANDED_ACCESS: 'Expanded Access' },
    colors: STUDY_TYPE_COLORS,
  },
  sponsorClass: {
    title: 'Sponsor / Funder Type',
    description: 'Lead sponsor funding source',
    order: ['INDUSTRY', 'NIH', 'FED', 'OTHER_GOV', 'NETWORK', 'INDIV', 'OTHER', 'UNKNOWN'],
    labels: {
      INDUSTRY: 'Industry', NIH: 'NIH', FED: 'Federal', OTHER_GOV: 'Other Government',
      NETWORK: 'Network', INDIV: 'Individual', OTHER: 'Academic / Other', UNKNOWN: 'Unknown',
    },
    colors: SPONSOR_CLASS_COLORS,
  },
  primaryPurpose: {
    title: 'Primary Purpose',
    description: 'Main clinical objective of the trial',
    order: [
      'TREATMENT', 'PREVENTION', 'DIAGNOSTIC', 'SUPPORTIVE_CARE', 'SCREENING',
      'HEALTH_SERVICES_RESEARCH', 'BASIC_SCIENCE', 'DEVICE_FEASIBILITY', 'ECT', 'OTHER',
    ],
    labels: {
      TREATMENT: 'Treatment', PREVENTION: 'Prevention', DIAGNOSTIC: 'Diagnostic',
      SUPPORTIVE_CARE: 'Supportive Care', SCREENING: 'Screening',
      HEALTH_SERVICES_RESEARCH: 'Health Services Research', BASIC_SCIENCE: 'Basic Science',
      DEVICE_FEASIBILITY: 'Device Feasibility', ECT: 'Educational / Counseling', OTHER: 'Other',
    },
    colors: PRIMARY_PURPOSE_COLORS,
  },
  ageGroup: {
    title: 'Eligible Age Group',
    description: 'Participant age eligibility (studies counted in each applicable group)',
    order: ['CHILD', 'ADULT', 'OLDER_ADULT'],
    labels: { CHILD: 'Child (< 18)', ADULT: 'Adult (18–64)', OLDER_ADULT: 'Older Adult (≥ 65)' },
    colors: AGE_GROUP_COLORS,
  },
  sex: {
    title: 'Sex Eligibility',
    description: 'Which sexes are eligible to enroll',
    order: ['ALL', 'FEMALE', 'MALE'],
    labels: { ALL: 'All Sexes', FEMALE: 'Female Only', MALE: 'Male Only' },
    colors: SEX_COLORS,
  },
  masking: {
    title: 'Masking (Blinding)',
    description: 'Who is blinded to treatment assignment',
    order: ['NONE', 'SINGLE', 'DOUBLE', 'TRIPLE', 'QUADRUPLE'],
    labels: { NONE: 'None (Open Label)', SINGLE: 'Single', DOUBLE: 'Double', TRIPLE: 'Triple', QUADRUPLE: 'Quadruple' },
    colors: MASKING_COLORS,
  },
  allocation: {
    title: 'Allocation',
    description: 'How participants are assigned to study arms',
    order: ['RANDOMIZED', 'NON_RANDOMIZED', 'NA'],
    labels: { RANDOMIZED: 'Randomized', NON_RANDOMIZED: 'Non-Randomized', NA: 'N/A' },
    colors: ALLOCATION_COLORS,
  },
}

export const DIMENSION_ORDER = [
  'phase', 'route', 'interventionType', 'studyType', 'sponsorClass',
  'primaryPurpose', 'ageGroup', 'sex', 'masking', 'allocation',
]

export const EXPLORER_DIMENSIONS = DIMENSION_ORDER.filter(k => k !== 'phase' && k !== 'sponsorClass')

// Curated examples for landing and empty-result suggestions
export const EXAMPLE_SEARCHES = [
  { query: 'CAR-T', field: 'intr' },
  { query: 'tumor infiltrating lymphocytes', field: 'intr' },
  { query: 'lentiviral vector', field: 'intr' },
  { query: 'mesenchymal stem cells', field: 'intr' },
  { query: 'AAV gene therapy', field: 'intr' },
  { query: 'iPSC', field: 'term' },
  { query: 'NK cell', field: 'intr' },
]

/** Shared row comparator for dimension charts (unknowns last, then config order, then total desc). */
export function sortDimensionRows(rows, order, totalKey = 'total') {
  return [...rows].sort((a, b) => {
    if (a.isUnknown !== b.isUnknown) return a.isUnknown ? 1 : -1
    if (order) {
      const ai = order.indexOf(a.key)
      const bi = order.indexOf(b.key)
      if (ai !== -1 || bi !== -1) return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi)
    }
    return b[totalKey] - a[totalKey]
  })
}
