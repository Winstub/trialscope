import { useMemo, useState } from 'react'
import { fmt, pct } from '../utils/format.js'

// Clean, self-contained equirectangular SVG silhouettes & coordinates for major clinical trial countries.
// Coordinates use viewBox="0 0 1000 500" where x = (lon + 180) / 360 * 1000 and y = (90 - lat) / 180 * 500.
export const REGION_MAP = {
  'North America': ['United States', 'Canada', 'Mexico', 'Puerto Rico'],
  Europe: [
    'United Kingdom', 'Germany', 'France', 'Spain', 'Italy', 'Netherlands', 'Belgium', 'Switzerland',
    'Poland', 'Sweden', 'Denmark', 'Norway', 'Finland', 'Austria', 'Czechia', 'Czech Republic',
    'Hungary', 'Portugal', 'Ireland', 'Greece', 'Romania', 'Ukraine', 'Russia', 'Russian Federation',
    'Bulgaria', 'Croatia', 'Slovakia', 'Serbia', 'Lithuania', 'Estonia', 'Latvia', 'Slovenia',
  ],
  'Asia-Pacific': [
    'China', 'Japan', 'South Korea', 'Korea, Republic of', 'Taiwan', 'Australia', 'India', 'Singapore',
    'Hong Kong', 'Thailand', 'New Zealand', 'Malaysia', 'Philippines', 'Vietnam', 'Indonesia', 'Pakistan',
  ],
  'Latin America': [
    'Brazil', 'Argentina', 'Chile', 'Colombia', 'Peru', 'Costa Rica', 'Panama', 'Uruguay', 'Ecuador', 'Guatemala',
  ],
  'Middle East & Africa': [
    'Israel', 'Turkey', 'Türkiye', 'South Africa', 'Egypt', 'Saudi Arabia', 'United Arab Emirates',
    'Lebanon', 'Jordan', 'Nigeria', 'Kenya', 'Morocco', 'Tunisia', 'Iran', 'Qatar',
  ],
}

export function getRegionForCountry(country) {
  for (const [region, list] of Object.entries(REGION_MAP)) {
    if (list.includes(country)) return region
  }
  return 'Other'
}

// Country polygons (simplified geographic silhouettes) + canonical CT.gov names + aliases
const COUNTRY_SHAPES = [
  { name: 'Canada', lon: -106, lat: 57, d: 'M105,90 L132,76 L195,70 L255,75 L302,102 L322,124 L298,136 L262,135 L234,142 L152,140 L125,126 Z' },
  { name: 'United States', lon: -99, lat: 39, d: 'M144,141 L234,142 L262,135 L292,140 L306,154 L286,184 L268,195 L248,190 L236,198 L222,194 L204,185 L168,184 L150,168 Z M94,74 L126,76 L124,96 L96,95 Z' },
  { name: 'Mexico', lon: -102, lat: 23, d: 'M172,185 L210,186 L226,204 L238,218 L224,226 L204,214 L182,202 Z' },
  { name: 'Colombia', lon: -74, lat: 4, d: 'M278,225 L302,226 L308,246 L290,256 L278,244 Z' },
  { name: 'Peru', lon: -75, lat: -10, d: 'M276,254 L296,258 L302,290 L288,298 L272,276 Z' },
  { name: 'Brazil', lon: -52, lat: -11, d: 'M302,240 L345,244 L388,268 L382,306 L354,330 L330,318 L314,292 L298,274 Z' },
  { name: 'Chile', lon: -71, lat: -34, d: 'M292,300 L304,302 L302,388 L292,390 L289,336 Z' },
  { name: 'Argentina', lon: -64, lat: -35, d: 'M304,308 L334,322 L338,354 L318,396 L304,394 L302,340 Z' },
  { name: 'United Kingdom', lon: -2, lat: 54, d: 'M486,92 L500,90 L504,114 L488,118 L484,104 Z' },
  { name: 'Ireland', lon: -8, lat: 53, d: 'M473,101 L483,100 L482,112 L472,112 Z' },
  { name: 'Portugal', lon: -8, lat: 39.5, d: 'M474,138 L481,138 L480,154 L473,154 Z' },
  { name: 'Spain', lon: -4, lat: 40, d: 'M481,134 L503,134 L504,154 L480,156 Z' },
  { name: 'France', lon: 2, lat: 46.5, d: 'M494,115 L516,115 L519,136 L496,138 L490,126 Z' },
  { name: 'Belgium', lon: 4.5, lat: 50.8, d: 'M511,109 L519,109 L519,115 L511,115 Z' },
  { name: 'Netherlands', lon: 5.3, lat: 52.3, d: 'M512,102 L521,102 L520,109 L512,109 Z' },
  { name: 'Germany', lon: 10.4, lat: 51, d: 'M520,100 L539,100 L540,122 L519,122 Z' },
  { name: 'Switzerland', lon: 8.2, lat: 46.8, d: 'M517,122 L529,122 L529,128 L517,128 Z' },
  { name: 'Italy', lon: 12.6, lat: 42.6, d: 'M522,128 L536,128 L546,152 L536,156 L526,142 Z' },
  { name: 'Austria', lon: 14.5, lat: 47.5, d: 'M529,121 L546,120 L546,128 L529,128 Z' },
  { name: 'Czechia', aliases: ['Czech Republic'], lon: 15.5, lat: 49.8, d: 'M535,112 L550,112 L549,120 L535,120 Z' },
  { name: 'Poland', lon: 19.3, lat: 52, d: 'M540,98 L562,98 L563,115 L540,115 Z' },
  { name: 'Denmark', lon: 9.8, lat: 56, d: 'M522,88 L533,88 L532,98 L522,98 Z' },
  { name: 'Norway', lon: 9.5, lat: 62, d: 'M514,62 L534,54 L536,84 L518,86 Z' },
  { name: 'Sweden', lon: 16, lat: 62, d: 'M534,56 L552,60 L549,92 L534,90 Z' },
  { name: 'Finland', lon: 26, lat: 64, d: 'M554,54 L574,58 L572,86 L553,86 Z' },
  { name: 'Hungary', lon: 19.5, lat: 47.2, d: 'M546,122 L561,122 L561,130 L546,130 Z' },
  { name: 'Romania', lon: 25, lat: 45.9, d: 'M561,120 L578,122 L578,136 L560,136 Z' },
  { name: 'Greece', lon: 22.8, lat: 39, d: 'M554,142 L569,144 L566,160 L554,158 Z' },
  { name: 'Ukraine', lon: 31.5, lat: 49, d: 'M563,104 L602,106 L602,126 L563,124 Z' },
  { name: 'Russia', aliases: ['Russian Federation'], lon: 92, lat: 62, d: 'M576,46 L678,42 L808,48 L918,62 L900,98 L814,106 L746,118 L660,114 L598,112 L578,96 Z' },
  { name: 'Turkey', aliases: ['Türkiye'], lon: 35, lat: 39, d: 'M572,140 L616,140 L616,154 L572,154 Z' },
  { name: 'Israel', lon: 34.9, lat: 31.5, d: 'M592,163 L599,163 L598,176 L592,176 Z' },
  { name: 'Saudi Arabia', lon: 44.5, lat: 24, d: 'M599,170 L638,172 L652,202 L616,214 L598,194 Z' },
  { name: 'Egypt', lon: 30.5, lat: 26.8, d: 'M568,168 L592,168 L594,194 L568,194 Z' },
  { name: 'Nigeria', lon: 8, lat: 9.5, d: 'M512,216 L536,216 L536,236 L512,236 Z' },
  { name: 'Kenya', lon: 37.8, lat: 0.5, d: 'M594,242 L612,242 L612,262 L594,262 Z' },
  { name: 'South Africa', lon: 24, lat: -29, d: 'M544,316 L588,314 L582,348 L552,350 Z' },
  { name: 'India', lon: 79, lat: 22, d: 'M686,166 L732,174 L742,206 L718,242 L702,242 L688,202 Z' },
  { name: 'China', lon: 104, lat: 35, d: 'M716,118 L792,110 L832,126 L836,168 L804,192 L754,194 L722,172 Z' },
  { name: 'South Korea', aliases: ['Korea, Republic of'], lon: 127.8, lat: 36.2, d: 'M844,142 L855,142 L854,158 L845,158 Z' },
  { name: 'Japan', lon: 138.5, lat: 36.5, d: 'M864,126 L882,124 L890,148 L874,166 L864,160 L870,142 Z' },
  { name: 'Taiwan', lon: 121, lat: 23.7, d: 'M832,182 L840,182 L839,194 L832,194 Z' },
  { name: 'Thailand', lon: 101, lat: 15.5, d: 'M766,198 L784,198 L784,224 L770,226 Z' },
  { name: 'Vietnam', lon: 106.5, lat: 16, d: 'M785,196 L798,204 L798,228 L786,226 Z' },
  { name: 'Malaysia', lon: 109, lat: 3.5, d: 'M774,234 L816,236 L816,248 L774,246 Z' },
  { name: 'Singapore', lon: 103.8, lat: 1.35, d: 'M782,244 L790,244 L790,251 L782,251 Z' },
  { name: 'Philippines', lon: 122, lat: 12.5, d: 'M826,204 L842,206 L844,232 L828,230 Z' },
  { name: 'Indonesia', lon: 118, lat: -2.5, d: 'M770,256 L848,256 L862,272 L776,272 Z' },
  { name: 'Australia', lon: 134, lat: -25, d: 'M806,294 L886,292 L916,322 L904,366 L842,368 L802,340 Z' },
  { name: 'New Zealand', lon: 173, lat: -41.5, d: 'M946,356 L964,352 L970,384 L952,390 Z' },
]

// Background continent land outlines (for countries without individual shapes so the map looks complete)
const CONTINENT_BACKDROP = [
  'M468,162 L572,162 L614,196 L622,252 L584,350 L544,348 L512,262 L462,226 Z', // Africa
  'M270,224 L388,266 L354,332 L318,398 L288,386 L270,276 Z', // South America
  'M584,142 L690,148 L734,174 L788,196 L724,186 L640,214 L596,174 Z', // Middle East & Central Asia
  'M298,42 L386,38 L374,84 L318,88 Z', // Greenland
]

function choroplethColor(count, max) {
  if (!count || max <= 0) return '#152234'
  const ratio = Math.pow(count / max, 0.52) // perceptual lift for smaller trial counts
  if (ratio < 0.16) return '#16354a'
  if (ratio < 0.34) return '#185064'
  if (ratio < 0.55) return '#1d7682'
  if (ratio < 0.78) return '#2ca8a8'
  return '#4be1d2'
}

export default function WorldMapChart({
  countryCounts,
  recruitingCountryCounts,
  totalTrials,
  selectedCountries = [],
  onToggleCountry,
}) {
  const [hovered, setHovered] = useState(null)

  const { shapeData, maxCount, mappedTotal } = useMemo(() => {
    const lookup = (shape) => {
      const names = [shape.name, ...(shape.aliases ?? [])]
      let count = 0
      let recruiting = 0
      let matchedKey = shape.name
      for (const n of names) {
        const c = countryCounts.get(n) ?? 0
        if (c > 0) {
          count += c
          recruiting += recruitingCountryCounts?.get(n) ?? 0
          matchedKey = n
        }
      }
      return { count, recruiting, matchedKey }
    }

    const rows = COUNTRY_SHAPES.map(shape => {
      const { count, recruiting, matchedKey } = lookup(shape)
      return { ...shape, count, recruiting, matchedKey }
    })

    const max = Math.max(0, ...rows.map(r => r.count))
    const mapped = rows.filter(r => r.count > 0).length
    return { shapeData: rows, maxCount: max, mappedTotal: mapped }
  }, [countryCounts, recruitingCountryCounts])

  const anySel = selectedCountries.length > 0

  return (
    <div className="card card-pad h-full flex flex-col">
      <div className="flex items-start justify-between gap-3 flex-wrap mb-3">
        <div>
          <h3 className="card-title">Global Trial Distribution Map</h3>
          <p className="card-sub">
            Hover any country for trial counts · click to filter ({fmt(mappedTotal)} mapped active territories)
          </p>
        </div>
        {/* Legend gradient */}
        <div className="flex items-center gap-2 text-[11px] text-[#93a4bb]">
          <span>0</span>
          <div className="flex items-center gap-0.5" aria-hidden="true">
            {['#152234', '#16354a', '#185064', '#1d7682', '#2ca8a8', '#4be1d2'].map(c => (
              <span key={c} className="w-4 h-2.5 rounded-[3px]" style={{ backgroundColor: c }} />
            ))}
          </div>
          <span className="tabular-nums">{fmt(maxCount)}</span>
        </div>
      </div>

      <div className="relative flex-1 min-h-[280px] rounded-[13px] bg-[#091220] border border-[#1d2a3a] overflow-hidden flex items-center justify-center p-2">
        <svg
          viewBox="0 0 1000 440"
          className="w-full h-auto max-h-[410px] select-none"
          role="img"
          aria-label="Interactive world choropleth map of clinical trial sites by country"
        >
          {/* Subtle latitude / longitude gridlines */}
          {[110, 220, 330].map(y => (
            <line key={`h-${y}`} x1="0" y1={y} x2="1000" y2={y} stroke="#1a2739" strokeDasharray="3 5" strokeWidth="0.9" />
          ))}
          {[200, 400, 600, 800].map(x => (
            <line key={`v-${x}`} x1={x} y1="0" x2={x} y2="440" stroke="#1a2739" strokeDasharray="3 5" strokeWidth="0.9" />
          ))}

          {/* Base landmass silhouettes */}
          {CONTINENT_BACKDROP.map((d, i) => (
            <path key={`bg-${i}`} d={d} fill="#101b2c" stroke="#1d2c42" strokeWidth="0.8" />
          ))}

          {/* Country choropleth paths */}
          {shapeData.map(c => {
            const isSel = selectedCountries.includes(c.matchedKey)
            const isHover = hovered?.matchedKey === c.matchedKey
            const fill = choroplethColor(c.count, maxCount)
            const dimmed = anySel && !isSel && c.count > 0
            return (
              <path
                key={c.name}
                d={c.d}
                fill={fill}
                fillOpacity={dimmed ? 0.35 : 1}
                stroke={isSel ? '#4be1d2' : isHover ? '#f3f7fc' : '#0b1422'}
                strokeWidth={isSel ? 2.2 : isHover ? 1.5 : 0.9}
                className={c.count > 0 ? 'cursor-pointer transition-all duration-150' : 'transition-opacity'}
                onMouseEnter={() => setHovered(c)}
                onMouseLeave={() => setHovered(null)}
                onClick={() => c.count > 0 && onToggleCountry?.(c.matchedKey)}
              >
                <title>{`${c.matchedKey}: ${fmt(c.count)} trials`}</title>
              </path>
            )
          })}

          {/* Glowing hub dots for top active countries */}
          {shapeData
            .filter(c => c.count > 0)
            .map(c => {
              const x = ((c.lon + 180) / 360) * 1000
              const y = ((90 - c.lat) / 180) * 440
              const r = 2.6 + Math.min(6.5, Math.sqrt(c.count / Math.max(1, maxCount)) * 6.5)
              const isSel = selectedCountries.includes(c.matchedKey)
              return (
                <g
                  key={`hub-${c.name}`}
                  className="cursor-pointer"
                  onMouseEnter={() => setHovered(c)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() => onToggleCountry?.(c.matchedKey)}
                >
                  <circle
                    cx={x}
                    cy={y}
                    r={r + 3.5}
                    fill="#4be1d2"
                    fillOpacity={isSel ? 0.35 : 0.14}
                  />
                  <circle
                    cx={x}
                    cy={y}
                    r={r}
                    fill={isSel ? '#ffffff' : '#4be1d2'}
                    stroke="#070e18"
                    strokeWidth="1.2"
                  />
                </g>
              )
            })}
        </svg>

        {/* Floating Obsidian Tooltip */}
        {hovered && (
          <div
            className="pointer-events-none absolute bottom-3 left-3 rounded-[12px] px-3.5 py-2.5 text-xs shadow-card-hover backdrop-blur-md"
            style={{ backgroundColor: '#172538fa', border: '1px solid #223043' }}
          >
            <p className="font-semibold text-[#f3f7fc] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#4be1d2]" aria-hidden="true" />
              {hovered.matchedKey}
            </p>
            <div className="mt-1.5 space-y-0.5 text-[#adbbce] tabular-nums">
              <p>
                Trials: <strong className="text-[#f3f7fc]">{fmt(hovered.count)}</strong>{' '}
                <span className="text-[#93a4bb]">({pct(hovered.count, totalTrials, 1)})</span>
              </p>
              {hovered.count > 0 && (
                <p>
                  Open to enrollment: <strong className="text-[#51dbad]">{fmt(hovered.recruiting)}</strong>
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
