import type { Food, FoodEntry } from '../types/db'
import { dateMs, localDateIso } from './bodyWeight'

export function shiftDay(day: string, delta: number) {
  const date = new Date(dateMs(day))
  date.setDate(date.getDate() + delta)
  return localDateIso(date)
}

export const MACROS = ['protein', 'carbs', 'fat'] as const

/** Keep fractions until display. A missing nutrient contributes nothing to the known subtotal. */
export function foodTotals(entries: (Food & { servings: number })[]) {
  const totals = { kcal: 0, protein: 0, carbs: 0, fat: 0, incomplete: false }
  for (const entry of entries) {
    totals.kcal += entry.kcal * entry.servings
    for (const key of MACROS) {
      if (entry[key] === null) totals.incomplete = true
      else totals[key] += entry[key] * entry.servings
    }
  }
  return totals
}

export const rounded = (value: number) => Math.round(value).toLocaleString()

export function portionLabel(food: Food, servings = 1) {
  if (servings === 1) return food.serving
  if (food.serving === '100 g' || food.serving === '100 ml') {
    return `${Number((servings * 100).toFixed(4))} ${food.serving.slice(4)}`
  }
  return `${servings} × ${food.serving}`
}

/** Use the last portion logged for each distinct food. Sorting is stable, so ties favour recent foods. */
export function savedFoods(entries: FoodEntry[]) {
  const seen = new Map<string, { food: FoodEntry; count: number }>()
  for (const food of [...entries].sort((a, b) => b.created_at.localeCompare(a.created_at))) {
    if (food.source === 'quick') continue
    const key = JSON.stringify([food.source, food.external_id, food.name, food.brand, food.serving]).toLowerCase()
    const found = seen.get(key)
    if (found) found.count++
    else seen.set(key, { food, count: 1 })
  }
  const all = [...seen.values()]
  return {
    recent: all.map((item) => item.food),
    frequent: all.filter((item) => item.count > 1).sort((a, b) => b.count - a.count).map((item) => item.food),
  }
}
