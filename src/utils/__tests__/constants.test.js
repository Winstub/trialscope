import { describe, it, expect } from 'vitest'
import {
  STATUS_CONFIG,
  STATUS_GROUP_CONFIG,
  STATUS_ORDER,
  PHASE_CONFIG,
  PHASE_ORDER,
  DIMENSION_CONFIG,
  DIMENSION_ORDER,
  SEARCH_COLORS,
} from '../constants.js'

describe('constants lookups', () => {
  it('defines labels, colors, and groups for every status in STATUS_ORDER', () => {
    expect(STATUS_ORDER.length).toBeGreaterThanOrEqual(14)
    for (const s of STATUS_ORDER) {
      expect(STATUS_CONFIG[s]).toBeDefined()
      expect(STATUS_CONFIG[s].label).toBeTruthy()
      expect(STATUS_CONFIG[s].color).toMatch(/^#[0-9a-f]{6}$/i)
      expect(STATUS_GROUP_CONFIG[STATUS_CONFIG[s].group]).toBeDefined()
      expect(STATUS_GROUP_CONFIG[STATUS_CONFIG[s].group].statuses).toContain(s)
    }
  })

  it('defines labels and colors for every phase in PHASE_ORDER', () => {
    expect(PHASE_ORDER).toEqual(['EARLY_PHASE1', 'PHASE1', 'PHASE2', 'PHASE3', 'PHASE4', 'NA'])
    for (const p of PHASE_ORDER) {
      expect(PHASE_CONFIG[p].label).toBeTruthy()
      expect(PHASE_CONFIG[p].shortLabel).toBeTruthy()
      expect(PHASE_CONFIG[p].color).toMatch(/^#[0-9a-f]{6}$/i)
    }
  })

  it('defines all explorer dimensions and search comparison colors', () => {
    expect(DIMENSION_ORDER).toHaveLength(10)
    for (const dim of DIMENSION_ORDER) {
      const cfg = DIMENSION_CONFIG[dim]
      expect(cfg).toBeDefined()
      expect(cfg.title).toBeTruthy()
      expect(Object.keys(cfg.labels).length).toBeGreaterThan(0)
      expect(Object.keys(cfg.colors).length).toBeGreaterThan(0)
    }
    expect(SEARCH_COLORS).toHaveLength(10)
  })
})
