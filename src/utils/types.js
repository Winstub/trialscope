/**
 * Shared JSDoc data shapes for TrialScope.
 *
 * @typedef {'intr' | 'cond' | 'term' | 'target'} SearchField
 * @typedef {'recruiting' | 'active' | 'no_longer'} StatusGroupKey
 * @typedef {'all' | StatusGroupKey} GroupFilterKey
 * @typedef {'overview' | 'geography' | 'trials' | 'compare'} NavView
 *
 * @typedef {object} SearchQuery
 * @property {string} query
 * @property {SearchField} field
 *
 * @typedef {object} TrialRecord
 * @property {string} id
 * @property {string} title
 * @property {string} status
 * @property {string[]} phases
 * @property {string} sponsor
 * @property {string} sponsorClass
 * @property {string[]} conditions
 * @property {string[]} interventions
 * @property {number | null} enrollment
 * @property {string | null} enrollmentType
 * @property {string | null} startDate
 * @property {number | null} startTs
 * @property {number | null} startYear
 * @property {string | null} primaryCompletionDate
 * @property {string | null} endDate
 * @property {number | null} endTs
 * @property {string | null} lastUpdateDate
 * @property {string[]} countries
 * @property {string[]} routes
 * @property {string[]} interventionTypes
 * @property {string} studyType
 * @property {string} purpose
 * @property {string[]} ages
 * @property {string | null} minAge
 * @property {string | null} maxAge
 * @property {boolean | null} healthyVolunteers
 * @property {string} sex
 * @property {string} masking
 * @property {string} allocation
 * @property {{ label: string, reason: string, evidence: Array<object> } | undefined} [target]
 *
 * @typedef {object} GroupCounts
 * @property {number} recruiting
 * @property {number} active
 * @property {number} no_longer
 *
 * @typedef {object} StudyStats
 * @property {number} total
 * @property {Record<string, number>} statusCounts
 * @property {Record<string, Record<string, number>>} phaseStatusMatrix
 * @property {Record<string, GroupCounts>} timelineByYear
 * @property {Record<string, Record<string, GroupCounts>>} dimByGroup
 *
 * @typedef {object} SearchEntry
 * @property {number} id
 * @property {string} key
 * @property {string} query
 * @property {SearchField} field
 * @property {TrialRecord[]} records
 * @property {StudyStats} stats
 * @property {number} totalCount
 * @property {boolean} truncated
 * @property {string | null} incomplete
 * @property {object | null} [profile]
 * @property {string | null} [siteQuery]
 * @property {string} retrievedAt
 * @property {boolean} [streaming]
 * @property {string} color
 *
 * @typedef {object} DashboardFilters
 * @property {string[]} status
 * @property {string[]} phase
 * @property {string[]} cls
 * @property {string[]} country
 * @property {string[]} sponsor
 * @property {string[]} condition
 * @property {string[]} intervention
 * @property {string[]} enr
 * @property {string[]} label
 * @property {string[]} route
 * @property {string[]} interventionType
 * @property {string[]} studyType
 * @property {string[]} purpose
 * @property {string[]} ageGroup
 * @property {string[]} sex
 * @property {string[]} masking
 * @property {string[]} allocation
 * @property {number | null} yearFrom
 * @property {number | null} yearTo
 * @property {string} text
 *
 * @typedef {object} ProgressState
 * @property {number} loaded
 * @property {number} total
 * @property {number} page
 * @property {{ attempt: number, waitMs: number } | null} retry
 * @property {string | null} [phase]
 */

export {}
