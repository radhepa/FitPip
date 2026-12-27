import { describe, expect, it } from 'vitest'
import type { FoodEntry } from '../types/db'
import { foodTotals, portionLabel, savedFoods, shiftDay } from './food'

const food: FoodEntry = {
  name: 'A', brand: null, serving: 'cup', servings: 1.5, kcal: 101.1, protein: 10, carbs: 12, fat: 0,
  source: 'custom', external_id: null, meal: 'breakfast', eaten_on: '2026-03-08', user_id: 'a', id: '1',
  created_at: '2026-03-08T08:00:00.000Z', updated_at: '2026-03-08T08:00:00.000Z',
}

describe('diary', () => {
  it('multiplies before summing, rounds only for display and marks partial macros', () => {
    expect(foodTotals([])).toEqual({ kcal: 0, protein: 0, carbs: 0, fat: 0, incomplete: false })
    const totals = foodTotals([food, { ...food, servings: 0.5, carbs: null }])
    expect(totals.kcal).toBeCloseTo(202.2)
    expect(totals).toMatchObject({ protein: 20, carbs: 18, fat: 0, incomplete: true })
    expect(foodTotals([food]).incomplete).toBe(false)
    expect(portionLabel({ ...food, serving: '100 g' }, 1.1)).toBe('110 g')
    expect(portionLabel({ ...food, serving: '100 ml' }, 2.5)).toBe('250 ml')
    expect(portionLabel(food, 0.5)).toBe('0.5 × cup')
  })

  it('prefers the latest portion and keeps foods with distinct brands separate', () => {
    const recent = { ...food, servings: 2, created_at: '2026-03-09T00:00:00.000Z' }
    const other = { ...food, brand: 'B', created_at: '2026-03-10T00:00:00.000Z' }
    expect(savedFoods([food, recent, other, { ...food, source: 'quick' }])).toEqual({ recent: [other, recent], frequent: [recent] })
  })

  it('moves by local calendar days across DST and year and leap boundaries', () => {
    expect(shiftDay('2026-03-08', 1)).toBe('2026-03-09')
    expect(shiftDay('2026-11-01', -1)).toBe('2026-10-31')
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01')
    expect(shiftDay('2024-03-01', -1)).toBe('2024-02-29')
  })
})
