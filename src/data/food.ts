import { MEALS, type Food, type FoodEntry, type Meal } from '../types/db'
import { MACROS, savedFoods, shiftDay } from '../lib/food'
import { invalidError, newId, nowIso, ownerId, putRow, removeRow, rowsOf, writeTx } from './local/store'

export type FoodInput = Food & { eaten_on: string; meal: Meal; servings: number }

export async function listFoodDay(day: string) {
  return rowsOf('food_entries').where('eaten_on').equals(day).sortBy('created_at')
}

export async function listSavedFoods() {
  return savedFoods(await rowsOf('food_entries').toArray())
}

function entry(input: FoodInput, existing?: FoodEntry): FoodEntry {
  const { eaten_on, meal, servings, kcal } = input
  const name = input.name.trim()
  const brand = input.brand?.trim() || null
  const serving = input.serving.trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(eaten_on) || shiftDay(eaten_on, 0) !== eaten_on) throw invalidError('Check the date.')
  if (!MEALS.includes(meal)) throw invalidError('Choose a meal.')
  if (!name || name.length > 150 || (brand && brand.length > 100)) throw invalidError('Check the food name and brand.')
  if (!serving || serving.length > 100) throw invalidError('Describe one serving.')
  if (!(servings > 0 && servings <= 1000)) throw invalidError('Enter more than 0 and up to 1,000 servings.')
  if (!(kcal >= 0 && kcal <= 99999)) throw invalidError('Enter calories from 0 to 99,999.')
  for (const key of MACROS) {
    const grams = input[key]
    if (grams !== null && !(grams >= 0 && grams <= 9999)) throw invalidError('Enter grams from 0 to 9,999 or leave them blank.')
  }
  const now = nowIso()
  return {
    ...input, name, brand, serving, id: existing?.id ?? newId(), user_id: ownerId(),
    created_at: existing?.created_at ?? now, updated_at: now,
  }
}

export function saveFood(input: FoodInput, existing?: FoodEntry) {
  return writeTx(() => putRow('food_entries', entry(input, existing), { isNew: !existing }))
}

export function deleteFood(id: string) {
  return writeTx(() => removeRow('food_entries', id))
}

export function copyMeal(foods: FoodEntry[], day: string) {
  return writeTx(async () => {
    for (const food of foods) await putRow('food_entries', entry({ ...food, eaten_on: day }), { isNew: true })
  })
}
