import { describe, expect, it } from 'vitest'
import { parseDistanceMetres, parseReps, parseRpe, parseWeight } from './parse'

describe('parseRpe', () => {
  it('reads 1 to 10 in half steps', () => {
    expect(parseRpe('8')).toEqual({ ok: true, value: 8 })
    expect(parseRpe('8.5')).toEqual({ ok: true, value: 8.5 })
    expect(parseRpe(' 7,5 ')).toEqual({ ok: true, value: 7.5 })
    expect(parseRpe('1')).toEqual({ ok: true, value: 1 })
    expect(parseRpe('10')).toEqual({ ok: true, value: 10 })
    expect(parseRpe('9.0')).toEqual({ ok: true, value: 9 })
  })

  it('treats blank as not recorded, which is valid', () => {
    expect(parseRpe('')).toEqual({ ok: true, value: null })
    expect(parseRpe('   ')).toEqual({ ok: true, value: null })
  })

  it('rejects out of range values, odd steps and junk', () => {
    for (const bad of ['0', '0.5', '10.5', '11', '7.3', '8.25', '-1', 'x', '8 9', '1e1', '.5', '8.']) {
      expect(parseRpe(bad)).toEqual({ ok: false })
    }
  })
})

describe('parseWeight', () => {
  it('parses integers and decimals, including a comma decimal separator', () => {
    expect(parseWeight('135')).toBe(135)
    expect(parseWeight('132.5')).toBe(132.5)
    expect(parseWeight('132,5')).toBe(132.5)
    expect(parseWeight(' 45. ')).toBe(45)
    expect(parseWeight('.5')).toBe(0.5)
  })

  it('treats blank as bodyweight (0)', () => {
    expect(parseWeight('')).toBe(0)
    expect(parseWeight('  ')).toBe(0)
  })

  it('rejects junk and negatives', () => {
    expect(parseWeight('abc')).toBeNull()
    expect(parseWeight('-5')).toBeNull()
    expect(parseWeight('1e3')).toBeNull()
    expect(parseWeight('12.3.4')).toBeNull()
    expect(parseWeight('99999.5')).toBeNull()
    expect(parseWeight('100000')).toBeNull()
  })
})

describe('parseReps', () => {
  it('parses whole numbers of at least 1', () => {
    expect(parseReps('8')).toBe(8)
    expect(parseReps(' 12 ')).toBe(12)
  })

  it('rejects blank, zero, decimals and junk', () => {
    expect(parseReps('')).toBeNull()
    expect(parseReps('0')).toBeNull()
    expect(parseReps('8.5')).toBeNull()
    expect(parseReps('x')).toBeNull()
    expect(parseReps('5000')).toBeNull()
  })
})

describe('parseDistanceMetres', () => {
  it('preserves the recorded distance on time-only edits, including after switching units', () => {
    expect(parseDistanceMetres('3.13', 'mi', 5029.2)).toBe(5029.2)
    expect(parseDistanceMetres('3,11', 'mi', 5000)).toBe(5000)
    expect(parseDistanceMetres('1094', 'yd', 1000)).toBe(1000)
  })

  it('converts a changed distance and allows clearing the distance', () => {
    expect(parseDistanceMetres('3.13', 'mi')).toBe(5037.25)
    expect(parseDistanceMetres('5,2', 'km', 5000)).toBe(5200)
    expect(parseDistanceMetres('', 'mi', 5000)).toBeNull()
  })

  it('checks the converted and rounded value against storage limits', () => {
    expect(parseDistanceMetres('0.001', 'm')).toBeUndefined()
    expect(parseDistanceMetres('1000', 'km')).toBe(1_000_000)
    expect(parseDistanceMetres('1000', 'mi')).toBeUndefined()
  })
})
