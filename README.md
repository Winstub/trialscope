# TrialScope

Executive clinical trial analytics for [ClinicalTrials.gov](https://clinicaltrials.gov) built with React, Vite, Tailwind CSS, and Recharts. Search any intervention, condition, free-text term, or molecular target to explore recruitment trends, phases, sponsors, global geography, enrollment, and individual trial records in real time.

## Features

- **Four Top-Nav Views**
  - **Overview**: 4-column executive KPI strip with actual yearly sparklines, smooth gradient trial start timeline, Recruitment Status donut, Phase × Status heatmap matrix, Sponsor-by-Phase Competitive Landscape chart, top conditions/interventions/sponsors panels, and cross-filterable dimension charts.
  - **Geography**: Interactive self-contained SVG world choropleth map with hover tooltips, region filters, and click-to-filter country rankings.
  - **Trials**: Searchable, sortable clinical trials directory with per-trial bookmarking (`Saved` filter persisted in `localStorage`), CSV export, and a 492px right-side **Trial Detail Drawer**.
  - **Compare**: Multi-query side-by-side benchmarking (`/?q=pembrolizumab&q=nivolumab&t=compare`) with KPI comparison cards, overlaid gradient/dashed timelines, Sponsor-by-Phase comparison, and normalized dimension charts.
- **Independent Cross-Filtering & Navigation**
  - Clicking any chart, heatmap cell, map territory, condition, intervention, or dimension bar filters independently without overwriting table text search.
  - Sibling facet counts remain visible when a facet value is active, enabling seamless switching and multi-select.
  - Filters and sorting are scoped independently per search tab, with full URL sharing and browser Back/Forward (`pushState` / `popstate`) support.
- **Fast Progressive Loading & Caching**
  - Studies render progressively as ClinicalTrials.gov API v2 pages stream in, with a non-blocking progress indicator.
  - Shared multi-query URLs restore in parallel.
  - Recent query results are cached in `sessionStorage` with a 15-minute TTL and safe quota-exceeded fallback.
- **Molecular Target Search**
  - Scope *Target* (e.g., `PD-1`, `VEGF`, `HER2`, `CD19`) resolves synonyms and acting drugs via public Open Targets / ChEMBL data (with an offline fallback) and classifies trials into **Targets**, **Measures only**, and **Unclear** with transparent hover/drawer evidence. See [docs/TARGET_SEARCH.md](docs/TARGET_SEARCH.md).

## Public Data Notice

TrialScope uses exclusively public data from the ClinicalTrials.gov API v2 (NLM/NIH), Open Targets Platform, and ChEMBL. No API keys, credentials, or proprietary datasets are required. For research and informational purposes only — not for clinical decision-making.

## Development

```bash
npm ci
npm run dev          # Start Vite dev server (http://localhost:5173)
npm run lint         # Run ESLint across the repository
npm test             # Run Vitest unit tests
npm run test:target  # Run molecular target classifier test suite
npm run build        # Create production build in dist/
```
