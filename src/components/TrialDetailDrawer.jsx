import { useEffect, useState } from 'react'
import {
  Bookmark,
  Building2,
  Calendar,
  ExternalLink,
  FlaskConical,
  Globe2,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import { fetchStudyDetail, formatDate } from '../utils/api.js'
import { DIMENSION_CONFIG } from '../utils/constants.js'
import { fmt } from '../utils/format.js'
import { PhasePills, StatusPill } from './TrialTable.jsx'
import TargetBadge from './TargetBadge.jsx'

/**
 * 492px right-side executive Trial Detail Drawer.
 * Closes on Escape key, backdrop click, or close button.
 */
export default function TrialDetailDrawer({
  trial,
  isSaved = false,
  onToggleBookmark,
  onClose,
}) {
  const [extraState, setExtraState] = useState({ id: null, data: null })

  // Close on Escape
  useEffect(() => {
    if (!trial) return
    function onKey(e) {
      if (e.key === 'Escape') onClose?.()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [trial, onClose])

  // Fetch optional extended brief summary / official title on open
  useEffect(() => {
    const id = trial?.id
    if (!id) return
    const controller = new AbortController()
    fetchStudyDetail(id, { signal: controller.signal })
      .then(res => {
        if (!controller.signal.aborted) setExtraState({ id, data: res })
      })
      .catch(() => {
        if (!controller.signal.aborted) setExtraState({ id, data: null })
      })
    return () => controller.abort()
  }, [trial?.id])

  const extra = trial?.id && extraState.id === trial.id ? extraState.data : null
  const loadingExtra = Boolean(trial?.id && extraState.id !== trial.id)

  if (!trial) return null

  const sponsorClassLabel = DIMENSION_CONFIG.sponsorClass.labels[trial.sponsorClass] ?? trial.sponsorClass
  const studyTypeLabel    = DIMENSION_CONFIG.studyType.labels[trial.studyType] ?? trial.studyType
  const purposeLabel      = DIMENSION_CONFIG.primaryPurpose.labels[trial.purpose] ?? trial.purpose
  const allocationLabel   = DIMENSION_CONFIG.allocation.labels[trial.allocation] ?? trial.allocation
  const maskingLabel      = DIMENSION_CONFIG.masking.labels[trial.masking] ?? trial.masking
  const sexLabel          = DIMENSION_CONFIG.sex.labels[trial.sex] ?? trial.sex
  const ageLabels         = (trial.ages ?? []).map(a => DIMENSION_CONFIG.ageGroup.labels[a] ?? a)

  const timelineNodes = [
    { label: 'Start Date',         date: trial.startDate },
    { label: 'Primary Completion', date: trial.primaryCompletionDate },
    { label: 'Study Completion',   date: trial.endDate },
    { label: 'Last Updated',       date: trial.lastUpdateDate },
  ]

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-trial-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#040911]/75 backdrop-blur-[3px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* 492px Slide-over panel */}
      <aside className="drawer-slide-in relative z-10 w-full max-w-[492px] h-full bg-[#0e1826] border-l border-[#223043] shadow-drawer flex flex-col">
        {/* Sticky drawer header */}
        <div className="px-6 py-4 border-b border-[#1d2a3a] bg-[#0b1320]/95 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-mono text-sm font-bold text-[#4be1d2] tracking-tight">
              {trial.id}
            </span>
            {trial.target && <TargetBadge target={trial.target} />}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleBookmark?.(trial.id)}
              aria-pressed={isSaved}
              className={`h-[34px] px-3 rounded-[9px] border text-xs font-semibold inline-flex items-center gap-1.5 transition-all ${
                isSaved
                  ? 'bg-[#ffc17a]/15 border-[#ffc17a]/60 text-[#ffc17a]'
                  : 'bg-[#111d2def] border-[#2b394c] text-[#adbbce] hover:text-[#f3f7fc] hover:border-[#3d526e]'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} aria-hidden="true" />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close trial details"
              className="p-2 rounded-[9px] text-[#93a4bb] hover:text-[#f3f7fc] hover:bg-[#182638] transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Title & badges */}
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <StatusPill status={trial.status} />
              <PhasePills phases={trial.phases} />
            </div>
            <h2 id="drawer-trial-title" className="text-[1.08rem] font-semibold text-[#f3f7fc] leading-snug">
              {trial.title}
            </h2>
            {extra?.officialTitle && extra.officialTitle !== trial.title && (
              <p className="mt-2 text-xs text-[#93a4bb] leading-relaxed">{extra.officialTitle}</p>
            )}
          </div>

          {/* Key Dates Timeline */}
          <section className="rounded-[13px] bg-[#101a29] border border-[#223043] p-4">
            <h3 className="section-kicker flex items-center gap-1.5 mb-3.5">
              <Calendar className="w-3.5 h-3.5 text-[#4be1d2]" aria-hidden="true" />
              Key Dates Timeline
            </h3>
            <ol className="grid grid-cols-2 gap-3">
              {timelineNodes.map(node => (
                <li
                  key={node.label}
                  className="rounded-[10px] bg-[#0b1320] border border-[#1d2a3a] px-3 py-2.5"
                >
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#93a4bb]">
                    {node.label}
                  </span>
                  <span className="mt-1 block text-xs font-semibold text-[#f3f7fc] tabular-nums">
                    {formatDate(node.date)}
                  </span>
                </li>
              ))}
            </ol>
          </section>

          {/* Sponsor, Enrollment & Study Design */}
          <section className="rounded-[13px] bg-[#101a29] border border-[#223043] p-4 space-y-3.5">
            <h3 className="section-kicker flex items-center gap-1.5">
              <FlaskConical className="w-3.5 h-3.5 text-[#66acff]" aria-hidden="true" />
              Sponsor & Study Design
            </h3>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
              <div className="col-span-2">
                <dt className="text-[#93a4bb] flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" aria-hidden="true" /> Lead Sponsor
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#f3f7fc] flex items-center gap-2 flex-wrap">
                  <span>{trial.sponsor}</span>
                  <span className="pill-badge pill-neutral text-[10px]">{sponsorClassLabel}</span>
                </dd>
              </div>
              <div>
                <dt className="text-[#93a4bb]">Enrollment</dt>
                <dd className="mt-0.5 font-semibold text-[#f3f7fc] tabular-nums">
                  {trial.enrollment ? fmt(trial.enrollment) : 'Not reported'}
                  {trial.enrollmentType && (
                    <span className="ml-1.5 text-[10px] font-medium text-[#93a4bb] uppercase">
                      ({trial.enrollmentType.toLowerCase()})
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-[#93a4bb]">Study Type</dt>
                <dd className="mt-0.5 font-semibold text-[#f3f7fc]">{studyTypeLabel}</dd>
              </div>
              <div>
                <dt className="text-[#93a4bb]">Primary Purpose</dt>
                <dd className="mt-0.5 font-semibold text-[#f3f7fc]">{purposeLabel}</dd>
              </div>
              <div>
                <dt className="text-[#93a4bb]">Allocation</dt>
                <dd className="mt-0.5 font-semibold text-[#f3f7fc]">{allocationLabel}</dd>
              </div>
              <div>
                <dt className="text-[#93a4bb]">Masking</dt>
                <dd className="mt-0.5 font-semibold text-[#f3f7fc]">{maskingLabel}</dd>
              </div>
              <div>
                <dt className="text-[#93a4bb]">Routes</dt>
                <dd className="mt-0.5 font-semibold text-[#f3f7fc]">{(trial.routes ?? []).join(', ') || '—'}</dd>
              </div>
            </dl>
          </section>

          {/* Interventions & Conditions */}
          {(trial.interventions?.length > 0 || trial.conditions?.length > 0) && (
            <section className="rounded-[13px] bg-[#101a29] border border-[#223043] p-4 space-y-3.5">
              {trial.interventions?.length > 0 && (
                <div>
                  <h3 className="section-kicker mb-2">Interventions ({trial.interventions.length})</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {trial.interventions.map((iv, i) => (
                      <span key={`${iv}-${i}`} className="pill-badge pill-cyan">
                        {iv}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {trial.conditions?.length > 0 && (
                <div>
                  <h3 className="section-kicker mb-2">Conditions ({trial.conditions.length})</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {trial.conditions.map((c, i) => (
                      <span key={`${c}-${i}`} className="pill-badge pill-amber">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Eligibility Summary */}
          <section className="rounded-[13px] bg-[#101a29] border border-[#223043] p-4 space-y-3">
            <h3 className="section-kicker flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#aa90ff]" aria-hidden="true" />
              Eligibility Summary
            </h3>
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-[#93a4bb]">Sex</dt>
                <dd className="mt-0.5 font-semibold text-[#f3f7fc]">{sexLabel}</dd>
              </div>
              <div>
                <dt className="text-[#93a4bb]">Age Range</dt>
                <dd className="mt-0.5 font-semibold text-[#f3f7fc] tabular-nums">
                  {trial.minAge || trial.maxAge
                    ? `${trial.minAge ?? 'No min'} – ${trial.maxAge ?? 'No max'}`
                    : ageLabels.join(', ') || 'Not specified'}
                </dd>
              </div>
              <div>
                <dt className="text-[#93a4bb]">Standard Age Groups</dt>
                <dd className="mt-0.5 font-semibold text-[#f3f7fc]">
                  {ageLabels.length ? ageLabels.join(', ') : '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[#93a4bb]">Healthy Volunteers</dt>
                <dd className="mt-0.5 font-semibold text-[#f3f7fc]">
                  {trial.healthyVolunteers === true
                    ? 'Accepted'
                    : trial.healthyVolunteers === false
                      ? 'Not accepted'
                      : 'Not reported'}
                </dd>
              </div>
            </dl>
            {loadingExtra && <div className="skeleton h-12 w-full" />}
            {extra?.briefSummary && (
              <div className="pt-2.5 border-t border-[#1d2a3a]">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#93a4bb] mb-1">
                  Brief Summary
                </p>
                <p className="text-xs text-[#adbbce] leading-relaxed line-clamp-6">
                  {extra.briefSummary}
                </p>
              </div>
            )}
          </section>

          {/* Countries */}
          <section className="rounded-[13px] bg-[#101a29] border border-[#223043] p-4">
            <h3 className="section-kicker flex items-center gap-1.5 mb-2.5">
              <Globe2 className="w-3.5 h-3.5 text-[#51dbad]" aria-hidden="true" />
              Countries ({trial.countries?.length ?? 0})
            </h3>
            {trial.countries?.length ? (
              <div className="flex flex-wrap gap-1.5">
                {trial.countries.map(c => (
                  <span key={c} className="pill-badge pill-neutral">
                    {c}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#93a4bb]">No country locations recorded on ClinicalTrials.gov.</p>
            )}
          </section>

          {/* Target Evidence (when present) */}
          {trial.target && (
            <section className="rounded-[13px] bg-[#101a29] border border-[#223043] p-4 space-y-2.5">
              <h3 className="section-kicker flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#51dbad]" aria-hidden="true" />
                Molecular Target Evidence
              </h3>
              <p className="text-xs text-[#adbbce] leading-relaxed">{trial.target.reason}</p>
              {trial.target.evidence?.length > 0 && (
                <ul className="space-y-2 pt-1">
                  {trial.target.evidence.slice(0, 6).map((e, i) => (
                    <li
                      key={i}
                      className="rounded-[9px] bg-[#0b1320] border border-[#1d2a3a] p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-[#4be1d2]">{e.matched}</span>
                        <span className="text-[#93a4bb]">{e.where}</span>
                      </div>
                      <p className="text-[#f3f7fc] mt-1 leading-snug">“{e.snippet}”</p>
                      <p className="text-[11px] text-[#93a4bb] mt-0.5">{e.note}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>

        {/* Sticky footer CTA */}
        <div className="px-6 py-4 border-t border-[#1d2a3a] bg-[#0b1320]/95 flex items-center justify-between gap-3">
          <a
            href={`https://clinicaltrials.gov/study/${trial.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary flex-1"
          >
            <span>Open on ClinicalTrials.gov</span>
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      </aside>
    </div>
  )
}
