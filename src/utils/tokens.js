// Single source of truth for TrialScope's Dark Obsidian Executive Analytics palette.

export const OPEN_STATUSES = [
  'NOT_YET_RECRUITING',
  'RECRUITING',
  'ENROLLING_BY_INVITATION',
  'AVAILABLE',
]

export const OBSIDIAN_PALETTE = {
  bg: '#070e18',
  header: '#090f1af7',
  card: '#101a29',
  cardAlt: '#0e1826',
  border: '#223043',
  divider: '#1d2a3a',
  textPrimary: '#f3f7fc',
  textSecondary: '#adbbce',
  textMuted: '#93a4bb',
  cyan: '#4be1d2',
  cyanLine: '#42e2cd',
  green: '#51dbad',
  red: '#ff9c92',
  violet: '#aa90ff',
  blue: '#66acff',
  amber: '#ffc17a',
}

export const CHART_TOKENS = {
  grid: '#293647',
  gridSubtle: '#293647',
  axisText: '#93a4bb',
  axisMuted: '#64748b',
  cursorFill: 'rgba(75, 225, 210, 0.08)',
  cursorLight: 'rgba(102, 172, 255, 0.08)',
  refLine: '#ffc17a',
  refLabel: '#ffc17a',
  mutedBar: '#4c5f7a',
  primaryBar: '#4be1d2',
  primaryLine: '#42e2cd',
  comparisonDashed: '#8d9eb5',
  tooltipBg: '#172538fa',
  tooltipBorder: '#223043',
  fallbackColor: '#93a4bb',
}

export const FACET_COLORS = {
  enrollment: '#66acff',
  enrollmentMuted: '#51647d',
  sponsor: '#aa90ff',
  country: '#4be1d2',
  condition: '#ffc17a',
  intervention: '#51dbad',
}

const HEATMAP_SCALE = [
  { max: 0,    bg: '#0d1725', text: '#506480' },
  { max: 0.15, bg: '#13283d', text: '#9ad3ff' },
  { max: 0.35, bg: '#163c52', text: '#b5f3ec' },
  { max: 0.6,  bg: '#1c5c6b', text: '#e5fbf8' },
  { max: 0.8,  bg: '#278f8c', text: '#ffffff' },
  { max: 1,    bg: '#42e2cd', text: '#052824' },
]

export function heatCellStyle(value, max) {
  if (value === 0 || max === 0) return HEATMAP_SCALE[0]
  const ratio = value / max
  for (let i = 1; i < HEATMAP_SCALE.length - 1; i++) {
    if (ratio < HEATMAP_SCALE[i].max) return HEATMAP_SCALE[i]
  }
  return HEATMAP_SCALE[HEATMAP_SCALE.length - 1]
}

export const KPI_ACCENTS = {
  cyan: {
    bar: '#4be1d2',
    glow: 'rgba(75, 225, 210, 0.16)',
    iconBg: 'rgba(75, 225, 210, 0.13)',
    iconRing: 'rgba(75, 225, 210, 0.35)',
    iconText: '#4be1d2',
    sparkStroke: '#42e2cd',
  },
  green: {
    bar: '#51dbad',
    glow: 'rgba(81, 219, 173, 0.16)',
    iconBg: 'rgba(81, 219, 173, 0.13)',
    iconRing: 'rgba(81, 219, 173, 0.35)',
    iconText: '#51dbad',
    sparkStroke: '#51dbad',
  },
  violet: {
    bar: '#aa90ff',
    glow: 'rgba(170, 144, 255, 0.16)',
    iconBg: 'rgba(170, 144, 255, 0.13)',
    iconRing: 'rgba(170, 144, 255, 0.35)',
    iconText: '#aa90ff',
    sparkStroke: '#aa90ff',
  },
  amber: {
    bar: '#ffc17a',
    glow: 'rgba(255, 193, 122, 0.16)',
    iconBg: 'rgba(255, 193, 122, 0.13)',
    iconRing: 'rgba(255, 193, 122, 0.35)',
    iconText: '#ffc17a',
    sparkStroke: '#ffc17a',
  },
  blue: {
    bar: '#66acff',
    glow: 'rgba(102, 172, 255, 0.16)',
    iconBg: 'rgba(102, 172, 255, 0.13)',
    iconRing: 'rgba(102, 172, 255, 0.35)',
    iconText: '#66acff',
    sparkStroke: '#66acff',
  },
}

export const STATUS_COLORS = {
  NOT_YET_RECRUITING:        '#4be1d2',
  RECRUITING:                '#51dbad',
  ENROLLING_BY_INVITATION:   '#38bdf8',
  AVAILABLE:                 '#2dd4bf',
  ACTIVE_NOT_RECRUITING:     '#66acff',
  COMPLETED:                 '#aa90ff',
  TERMINATED:                '#ff9c92',
  SUSPENDED:                 '#ffc17a',
  WITHDRAWN:                 '#f59e0b',
  UNKNOWN:                   '#7b8ea8',
  APPROVED_FOR_MARKETING:    '#c084fc',
  WITHHELD:                  '#64748b',
  NO_LONGER_AVAILABLE:       '#6c7d96',
  TEMPORARILY_NOT_AVAILABLE: '#94a3b8',
}

export const STATUS_BADGE_TONE = {
  RECRUITING:                'pill-green',
  NOT_YET_RECRUITING:        'pill-cyan',
  ENROLLING_BY_INVITATION:   'pill-cyan',
  AVAILABLE:                 'pill-green',
  ACTIVE_NOT_RECRUITING:     'pill-blue',
  COMPLETED:                 'pill-violet',
  TERMINATED:                'pill-red',
  SUSPENDED:                 'pill-amber',
  WITHDRAWN:                 'pill-amber',
  UNKNOWN:                   'pill-neutral',
  APPROVED_FOR_MARKETING:    'pill-violet',
  WITHHELD:                  'pill-neutral',
  NO_LONGER_AVAILABLE:       'pill-neutral',
  TEMPORARILY_NOT_AVAILABLE: 'pill-neutral',
}

export const STATUS_GROUP_COLORS = {
  recruiting: '#51dbad',
  active:     '#66acff',
  no_longer:  '#7b8ea8',
}

export const PHASE_COLORS = {
  EARLY_PHASE1: '#ff9c92',
  PHASE1:       '#aa90ff',
  PHASE2:       '#66acff',
  PHASE3:       '#4be1d2',
  PHASE4:       '#51dbad',
  NA:           '#7b8ea8',
}

export const PHASE_BADGE_TONE = {
  EARLY_PHASE1: 'pill-red',
  PHASE1:       'pill-violet',
  PHASE2:       'pill-blue',
  PHASE3:       'pill-cyan',
  PHASE4:       'pill-green',
  NA:           'pill-neutral',
}

export const SPONSOR_CLASS_COLORS = {
  INDUSTRY:  '#4be1d2',
  NIH:       '#51dbad',
  FED:       '#66acff',
  OTHER_GOV: '#38bdf8',
  NETWORK:   '#aa90ff',
  INDIV:     '#ffc17a',
  OTHER:     '#93a4bb',
  UNKNOWN:   '#64748b',
}

export const ROUTE_COLORS = {
  'Intravenous':         '#4be1d2',
  'Subcutaneous':        '#aa90ff',
  'Oral':                '#51dbad',
  'Intratumoral':        '#ff9c92',
  'Intramuscular':       '#ffc17a',
  'Inhalation':          '#66acff',
  'Intranasal':          '#c084fc',
  'Intrathecal':         '#f472b6',
  'Intraperitoneal':     '#fb923c',
  'Topical/Transdermal': '#2dd4bf',
  'Intravitreal':        '#34d399',
  'Intravesical':        '#fbbf24',
  'Sublingual':          '#e879f9',
  'Ophthalmic':          '#38bdf8',
  'Injection (unspec.)': '#93a4bb',
  'Not Specified':       '#64748b',
}

export const INTERVENTION_TYPE_COLORS = {
  DRUG:                '#4be1d2',
  BIOLOGICAL:          '#aa90ff',
  DEVICE:              '#51dbad',
  PROCEDURE:           '#66acff',
  BEHAVIORAL:          '#ffc17a',
  GENETIC:             '#ff9c92',
  DIETARY_SUPPLEMENT:  '#34d399',
  COMBINATION_PRODUCT: '#c084fc',
  DIAGNOSTIC_TEST:     '#38bdf8',
  RADIATION:           '#f472b6',
  OTHER:               '#93a4bb',
}

export const STUDY_TYPE_COLORS = {
  INTERVENTIONAL:  '#4be1d2',
  OBSERVATIONAL:   '#66acff',
  EXPANDED_ACCESS: '#ffc17a',
}

export const PRIMARY_PURPOSE_COLORS = {
  TREATMENT:                '#4be1d2',
  PREVENTION:               '#51dbad',
  DIAGNOSTIC:               '#ffc17a',
  SUPPORTIVE_CARE:          '#66acff',
  SCREENING:                '#aa90ff',
  HEALTH_SERVICES_RESEARCH: '#ff9c92',
  BASIC_SCIENCE:            '#34d399',
  DEVICE_FEASIBILITY:       '#c084fc',
  ECT:                      '#fb923c',
  OTHER:                    '#93a4bb',
}

export const AGE_GROUP_COLORS = {
  CHILD:       '#aa90ff',
  ADULT:       '#4be1d2',
  OLDER_ADULT: '#66acff',
}

export const SEX_COLORS = {
  ALL:    '#93a4bb',
  FEMALE: '#ff9c92',
  MALE:   '#66acff',
}

export const MASKING_COLORS = {
  NONE:      '#7b8ea8',
  SINGLE:    '#93c5fd',
  DOUBLE:    '#66acff',
  TRIPLE:    '#aa90ff',
  QUADRUPLE: '#4be1d2',
}

export const ALLOCATION_COLORS = {
  RANDOMIZED:     '#51dbad',
  NON_RANDOMIZED: '#ffc17a',
  NA:             '#7b8ea8',
}

// High-contrast obsidian series colors for multi-search comparison
export const SEARCH_COLORS = [
  '#42e2cd', // primary cyan
  '#66acff', // electric blue
  '#aa90ff', // soft violet
  '#ffc17a', // warm amber
  '#51dbad', // mint green
  '#ff9c92', // coral red
  '#38bdf8', // sky
  '#e879f9', // orchid
  '#a3e635', // lime
  '#fb923c', // tangerine
]
