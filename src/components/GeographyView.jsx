import { useMemo, useState } from 'react'
import { Globe2, MapPin, Building, Search } from 'lucide-react'
import WorldMapChart, { getRegionForCountry, REGION_MAP } from './WorldMapChart.jsx'
import FacetList from './FacetList.jsx'
import { facet, toggleIn, topN } from '../utils/filters.js'
import { OPEN_STATUSES, FACET_COLORS } from '../utils/tokens.js'
import { fmt, pct } from '../utils/format.js'

const REGION_ORDER = Object.keys(REGION_MAP)

export default function GeographyView({ entry, filters, setFilters, filtered }) {
  const { records } = entry
  const [countryQuery, setCountryQuery] = useState('')

  const toggleCountry = key =>
    setFilters(f => ({ ...f, country: toggleIn(f.country ?? [], key) }))

  // Sibling-preserving country counts (ignoring country filter itself)
  const countryCounts = useMemo(
    () => facet(records, filters, ['country'], r => r.countries),
    [records, filters],
  )

  const recruitingCountryCounts = useMemo(() => {
    const map = new Map()
    for (const r of filtered) {
      if (!OPEN_STATUSES.includes(r.status)) continue
      for (const c of r.countries) map.set(c, (map.get(c) ?? 0) + 1)
    }
    return map
  }, [filtered])

  const metrics = useMemo(() => {
    const distinctCountries = new Set()
    let multiCountry = 0
    let withLocation = 0
    const regionSets = new Map(REGION_ORDER.map(r => [r, 0]))

    for (const r of filtered) {
      if (r.countries.length > 0) withLocation++
      if (r.countries.length > 1) multiCountry++
      const seenRegions = new Set()
      for (const c of r.countries) {
        distinctCountries.add(c)
        const reg = getRegionForCountry(c)
        if (regionSets.has(reg)) seenRegions.add(reg)
      }
      for (const reg of seenRegions) regionSets.set(reg, regionSets.get(reg) + 1)
    }

    const topCountry = topN(countryCounts, 1)[0] ?? null
    return {
      distinctCount: distinctCountries.size,
      multiCountry,
      withLocation,
      topCountry,
      regions: REGION_ORDER.map(name => ({ name, count: regionSets.get(name) ?? 0 })),
    }
  }, [filtered, countryCounts])

  const allCountryItems = useMemo(() => {
    const q = countryQuery.trim().toLowerCase()
    return topN(countryCounts, 200)
      .filter(([name]) => !q || name.toLowerCase().includes(q))
      .map(([k, n]) => ({ key: k, label: k, count: n }))
  }, [countryCounts, countryQuery])

  function filterRegion(regionName) {
    const candidates = (REGION_MAP[regionName] ?? []).filter(c => countryCounts.has(c))
    if (!candidates.length) return
    const allSelected = candidates.every(c => filters.country.includes(c))
    setFilters(f => ({
      ...f,
      country: allSelected
        ? f.country.filter(c => !candidates.includes(c))
        : [...new Set([...f.country, ...candidates])],
    }))
  }

  return (
    <div className="space-y-5">
      {/* Geographic summary metrics */}
      <section aria-label="Geographic summary" className="kpi-grid">
        <div className="card card-pad relative overflow-hidden">
          <span className="absolute top-0 left-0 right-0 h-[2px] bg-[#4be1d2]" aria-hidden="true" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-[0.06em] text-[#93a4bb]">Countries Active</span>
            <Globe2 className="w-4 h-4 text-[#4be1d2]" aria-hidden="true" />
          </div>
          <p className="kpi-value mt-3">{fmt(metrics.distinctCount)}</p>
          <p className="text-xs text-[#adbbce] mt-2 tabular-nums">
            {fmt(metrics.withLocation)} trials with site locations
          </p>
        </div>

        <div className="card card-pad relative overflow-hidden">
          <span className="absolute top-0 left-0 right-0 h-[2px] bg-[#66acff]" aria-hidden="true" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-[0.06em] text-[#93a4bb]">Leading Country</span>
            <MapPin className="w-4 h-4 text-[#66acff]" aria-hidden="true" />
          </div>
          <p className="mt-3 text-[1.45rem] font-semibold text-[#f3f7fc] truncate leading-tight">
            {metrics.topCountry ? metrics.topCountry[0] : '—'}
          </p>
          <p className="text-xs text-[#adbbce] mt-2 tabular-nums">
            {metrics.topCountry
              ? `${fmt(metrics.topCountry[1])} trials (${pct(metrics.topCountry[1], filtered.length, 1)})`
              : 'No location data'}
          </p>
        </div>

        <div className="card card-pad relative overflow-hidden">
          <span className="absolute top-0 left-0 right-0 h-[2px] bg-[#aa90ff]" aria-hidden="true" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-[0.06em] text-[#93a4bb]">Multi-Country Trials</span>
            <Building className="w-4 h-4 text-[#aa90ff]" aria-hidden="true" />
          </div>
          <p className="kpi-value mt-3">{pct(metrics.multiCountry, metrics.withLocation)}</p>
          <p className="text-xs text-[#adbbce] mt-2 tabular-nums">
            {fmt(metrics.multiCountry)} global multi-region studies
          </p>
        </div>

        <div className="card card-pad relative overflow-hidden">
          <span className="absolute top-0 left-0 right-0 h-[2px] bg-[#51dbad]" aria-hidden="true" />
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-[0.06em] text-[#93a4bb]">Regions Covered</span>
            <Globe2 className="w-4 h-4 text-[#51dbad]" aria-hidden="true" />
          </div>
          <p className="kpi-value mt-3">{metrics.regions.filter(r => r.count > 0).length} / 5</p>
          <p className="text-xs text-[#adbbce] mt-2">Click a region chip below to toggle</p>
        </div>
      </section>

      {/* Regional filter strip */}
      <div className="card-solid px-4 py-3 flex flex-wrap items-center gap-2" role="group" aria-label="Filter by region">
        <span className="section-kicker mr-1">Regions</span>
        {metrics.regions.map(reg => {
          const candidates = (REGION_MAP[reg.name] ?? []).filter(c => countryCounts.has(c))
          const active = candidates.length > 0 && candidates.every(c => filters.country.includes(c))
          return (
            <button
              key={reg.name}
              type="button"
              disabled={reg.count === 0}
              onClick={() => filterRegion(reg.name)}
              aria-pressed={active}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-[10px] text-xs font-medium border transition-all tabular-nums disabled:opacity-40 ${
                active
                  ? 'bg-[#4be1d2]/15 border-[#4be1d2]/60 text-[#4be1d2]'
                  : 'bg-[#111d2def] border-[#223043] text-[#adbbce] hover:border-[#3d526e] hover:text-[#f3f7fc]'
              }`}
            >
              <span>{reg.name}</span>
              <span className="text-[#93a4bb] font-semibold">{fmt(reg.count)}</span>
            </button>
          )
        })}
      </div>

      {/* Map + Country Rankings */}
      <div className="geo-grid [&>*]:min-w-0">
        <WorldMapChart
          countryCounts={countryCounts}
          recruitingCountryCounts={recruitingCountryCounts}
          totalTrials={filtered.length}
          selectedCountries={filters.country}
          onToggleCountry={toggleCountry}
        />

        <div className="space-y-3">
          <div className="relative">
            <label htmlFor="geo-country-search" className="sr-only">Filter countries list</label>
            <Search
              className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#93a4bb] pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="geo-country-search"
              type="search"
              value={countryQuery}
              onChange={e => setCountryQuery(e.target.value)}
              placeholder="Find a country…"
              className="ctrl-input w-full pl-10 pr-3"
            />
          </div>
          <FacetList
            title="Country Rankings"
            subtitle="Trials with ≥1 site in territory · click to cross-filter"
            items={allCountryItems}
            selected={filters.country}
            onToggle={toggleCountry}
            maxRows={12}
            color={FACET_COLORS.country}
          />
        </div>
      </div>
    </div>
  )
}
