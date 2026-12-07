import { describe, it, expect } from 'vitest'
import { fmt, fmtCompact, pct, csvCell, slug, axisLabel } from '../format.js'

describe('number formatting', () => {
  it('formats numbers with US grouping and handles nullish values', () => {
    expect(fmt(1234567)).toBe('1,234,567')
    expect(fmt(0)).toBe('0')
    expect(fmt(null)).toBe('0')
    expect(fmt(undefined)).toBe('0')
  })

  it('formats compact numbers and handles nullish values', () => {
    expect(fmtCompact(null)).toBe('—')
    expect(fmtCompact(undefined)).toBe('—')
    expect(fmtCompact(0)).toBe('0')
    expect(fmtCompact(1500)).toBe('1.5K')
    expect(fmtCompact(2_400_000)).toBe('2.4M')
  })

  it('formats percentages safely for zero totals', () => {
    expect(pct(25, 100)).toBe('25%')
    expect(pct(1, 3, 1)).toBe('33.3%')
    expect(pct(5, 0)).toBe('—')
  })
})

describe('CSV escaping and formula-injection guard', () => {
  it('escapes quotes, commas, and newlines per RFC-4180', () => {
    expect(csvCell(null)).toBe('')
    expect(csvCell(undefined)).toBe('')
    expect(csvCell('plain')).toBe('plain')
    expect(csvCell('a, b')).toBe('"a, b"')
    expect(csvCell('say "hi"')).toBe('"say ""hi"""')
    expect(csvCell('line1\nline2')).toBe('"line1\nline2"')
  })

  it('prefixes spreadsheet formula triggers while preserving negative numbers', () => {
    expect(csvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)")
    expect(csvCell('+cmd')).toBe("'+cmd")
    expect(csvCell('-cmd')).toBe("'-cmd")
    expect(csvCell('@evil')).toBe("'@evil")
    expect(csvCell(-42)).toBe('-42')
    expect(csvCell('-3.14')).toBe('-3.14')
  })
})

describe('string helpers', () => {
  it('builds URL/file-safe slugs with 48-char cap and fallback', () => {
    expect(slug('CAR-T Cell Therapy!')).toBe('car-t-cell-therapy')
    expect(slug('   !!!   ')).toBe('trials')
    expect(slug('a'.repeat(80))).toHaveLength(48)
  })

  it('truncates long axis labels with ellipsis', () => {
    expect(axisLabel('Short', 10)).toBe('Short')
    expect(axisLabel('0123456789', 10)).toBe('0123456789')
    expect(axisLabel('01234567890', 10)).toBe('012345678…')
  })
})
