// Single source of truth for TrialScope's visual design tokens:
// cohesive, calmer clinical-analytics palette tuned for WCAG AA contrast.

export const OPEN_STATUSES = [
  'NOT_YET_RECRUITING',
  'RECRUITING',
  'ENROLLING_BY_INVITATION',
  'AVAILABLE',
]

export const CHART_TOKENS = {
  grid: '#e2e8f0',
  gridSubtle: '#f1f5f9',
  axisText: '#475569',
  axisMuted: '#64748b',
  cursorFill: '#f1f5f9',
  cursorLight: '#f8fafc',
  refLine: '#d97706',
  refLabel: '#b45309',
  mutedBar: '#94a3b8',
  primaryBar: '#1d4ed8',
  fallbackColor: '#64748b',
}

export const FACET_COLORS = {
  enrollment: '#1d4ed8',
  enrollmentMuted: '#94a3b8',
  sponsor: '#6d28d9',
  country: '#0f766e',
  condition: '#b45309',
}

const HEATMAP_SCALE = [
  { max: 0,    bg: '#f8fafc', text: '#64748b' },
  { max: 0.15, bg: '#eff6ff', text: '#1e40af' },
  { max: 0.35, bg: '#dbeafe', text: '#1e3a8a' },
  { max: 0.6,  bg: '#93c5fd', text: '#0f172a' },
  { max: 0.8,  bg: '#2563eb', text: '#ffffff' },
  { max: 1,    bg: '#1e40af', text: '#ffffff' },
]

export function heatCellStyle(value, max) {
  if (value === 0 || max === 0) return HEATMAP_SCALE[0]
  const ratio = value / max
  for (let i = 1; i < HEATMAP_SCALE.length - 1; i++) {
    if (ratio < HEATMAP_SCALE[i].max) return HEATMAP_SCALE[i]
  }
  return HEATMAP_SCALE[HEATMAP_SCALE.length - 1]
}

export const KPI_TONES = {
  slate:  'bg-slate-100 text-slate-700',
  green:  'bg-emerald-50 text-emerald-700',
  violet: 'bg-violet-50 text-violet-700',
  blue:   'bg-blue-50 text-blue-700',
  amber:  'bg-amber-50 text-amber-800',
  teal:   'bg-teal-50 text-teal-700',
}

export const STATUS_COLORS = {
  NOT_YET_RECRUITING:        '#34d399',
  RECRUITING:                '#15803d',
  ENROLLING_BY_INVITATION:   '#0f766e',
  AVAILABLE:                 '#0d9488',
  ACTIVE_NOT_RECRUITING:     '#1d4ed8',
  COMPLETED:                 '#4f46e5',
  TERMINATED:                '#dc2626',
  SUSPENDED:                 '#c2410c',
  WITHDRAWN:                 '#b45309',
  UNKNOWN:                   '#64748b',
  APPROVED_FOR_MARKETING:    '#7e22ce',
  WITHHELD:                  '#94a3b8',
  NO_LONGER_AVAILABLE:       '#57534e',
  TEMPORARILY_NOT_AVAILABLE: '#78716c',
}

// Colors used for the 3 stacked/grouped status buckets (all >= 4.5:1 on white)
export const STATUS_GROUP_COLORS = {
  recruiting: '#15803d',
  active:     '#1d4ed8',
  no_longer:  '#475569',
}

export const PHASE_COLORS = {
  EARLY_PHASE1: '#a21caf',
  PHASE1:       '#6d28d9',
  PHASE2:       '#1d4ed8',
  PHASE3:       '#047857',
  PHASE4:       '#b45309',
  NA:           '#64748b',
}

export const SPONSOR_CLASS_COLORS = {
  INDUSTRY:  '#1d4ed8',
  NIH:       '#047857',
  FED:       '#0369a1',
  OTHER_GOV: '#0f766e',
  NETWORK:   '#6d28d9',
  INDIV:     '#b45309',
  OTHER:     '#64748b',
  UNKNOWN:   '#94a3b8',
}

export const ROUTE_COLORS = {
  'Intravenous':         '#1d4ed8',
  'Subcutaneous':        '#6d28d9',
  'Oral':                '#15803d',
  'Intratumoral':        '#be123c',
  'Intramuscular':       '#b45309',
  'Inhalation':          '#0369a1',
  'Intranasal':          '#7e22ce',
  'Intrathecal':         '#9f1239',
  'Intraperitoneal':     '#c2410c',
  'Topical/Transdermal': '#0f766e',
  'Intravitreal':        '#065f46',
  'Intravesical':        '#92400e',
  'Sublingual':          '#a21caf',
  'Ophthalmic':          '#1e40af',
  'Injection (unspec.)': '#64748b',
  'Not Specified':       '#94a3b8',
}

export const INTERVENTION_TYPE_COLORS = {
  DRUG:                '#1d4ed8',
  BIOLOGICAL:          '#6d28d9',
  DEVICE:              '#15803d',
  PROCEDURE:           '#0369a1',
  BEHAVIORAL:          '#b45309',
  GENETIC:             '#be123c',
  DIETARY_SUPPLEMENT:  '#047857',
  COMBINATION_PRODUCT: '#7e22ce',
  DIAGNOSTIC_TEST:     '#a21caf',
  RADIATION:           '#9f1239',
  OTHER:               '#64748b',
}

export const STUDY_TYPE_COLORS = {
  INTERVENTIONAL:  '#1d4ed8',
  OBSERVATIONAL:   '#15803d',
  EXPANDED_ACCESS: '#b45309',
}

export const PRIMARY_PURPOSE_COLORS = {
  TREATMENT:                '#1d4ed8',
  PREVENTION:               '#15803d',
  DIAGNOSTIC:               '#b45309',
  SUPPORTIVE_CARE:          '#0369a1',
  SCREENING:                '#6d28d9',
  HEALTH_SERVICES_RESEARCH: '#be123c',
  BASIC_SCIENCE:            '#047857',
  DEVICE_FEASIBILITY:       '#a21caf',
  ECT:                      '#92400e',
  OTHER:                    '#64748b',
}

export const AGE_GROUP_COLORS = {
  CHILD:       '#6d28d9',
  ADULT:       '#1d4ed8',
  OLDER_ADULT: '#0f766e',
}

export const SEX_COLORS = {
  ALL:    '#64748b',
  FEMALE: '#be185d',
  MALE:   '#1d4ed8',
}

export const MASKING_COLORS = {
  NONE:      '#94a3b8',
  SINGLE:    '#93c5fd',
  DOUBLE:    '#3b82f6',
  TRIPLE:    '#1d4ed8',
  QUADRUPLE: '#1e3a8a',
}

export const ALLOCATION_COLORS = {
  RANDOMIZED:     '#15803d',
  NON_RANDOMIZED: '#b45309',
  NA:             '#94a3b8',
}

// Colors assigned to successive search entries (all >= 4.5:1 contrast with white text)
export const SEARCH_COLORS = [
  '#1d4ed8', // cobalt blue
  '#0f766e', // deep teal
  '#6d28d9', // muted violet
  '#c2410c', // burnt rust
  '#be123c', // crimson rose
  '#0369a1', // ocean blue
  '#15803d', // forest green
  '#a16207', // deep ochre
  '#7e22ce', // royal purple
  '#4d7c0f', // moss green
]
