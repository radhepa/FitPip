import type { Food } from '../types/db'
import { brand } from '../config/brand'
import { isNativeApp } from '../lib/native'

type RecordData = Record<string, unknown>
const record = (value: unknown): RecordData => value && typeof value === 'object' ? value as RecordData : {}
const text = (value: unknown) => typeof value === 'string' ? value.trim() : ''
/** Search lists brands as tags like "xx:Oatly". */
const brands = (value: unknown) => Array.isArray(value) ? value.map((b) => text(b).replace(/^[a-z]{2}:/, '')).join(', ') : text(value)

/** Never turn absent, empty or malformed nutrition fields into zero. */
function amount(value: unknown) {
  if (value == null || value === '') return null
  return typeof value === 'number' || /^\d+(\.\d+)?$/.test(text(value)) ? Number(value) : NaN
}

// Full text search has the older nutriments format. Barcode reads use v3.6's explicit units.
// Keep all four values on the same basis, even if a macro is missing on that basis.
function product(raw: unknown): Food | null {
  const p = record(raw)
  const name = text(p.product_name)
  const code = text(p.code)
  if (!name || !/^\d{4,14}$/.test(code)) return null
  const size = text(p.serving_size)
  const hasSize = /[a-z]/i.test(size) && /[1-9]/.test(size)
  const set = record(record(p.nutrition).aggregated_set)
  const nutrients = record(set.nutrients)
  const legacy = record(p.nutriments)
  const hasPortion = hasSize && ['energy-kcal_serving', 'energy-kj_serving', 'energy_serving'].some((k) => amount(legacy[k]) != null)
  const per = set.per ?? (hasPortion ? 'serving' : '100g')
  if (per !== 'serving' && per !== '100g' && per !== '100ml') return null
  if (per === 'serving' && !hasSize) return null
  const liquid = per === '100ml' || (!set.per && (/^(ml|cl|l)$/i.test(text(p.product_quantity_unit)) || /\d\s*(ml|cl|l)\b/i.test(`${text(p.quantity)} ${size}`)))
  const serving = per === 'serving' ? size : liquid ? '100 ml' : '100 g'

  function read(key: string, unit = 'g') {
    if (!set.per) return amount(legacy[`${key}_${per}`])
    const n = record(nutrients[key])
    return n.unit === unit ? amount(n.value) : null
  }
  const calories = read('energy-kcal', 'kcal')
  const kj = read('energy-kj', 'kJ') ?? read('energy', 'kJ')
  if (calories == null && kj == null) return null
  const kcal = calories ?? Math.round(kj! / 4.184 * 100) / 100
  const protein = read('proteins')
  const carbs = read('carbohydrates')
  const fat = read('fat')
  const macros = [protein, carbs, fat]
  const portionGrams = size.match(/(\d+(?:[.,]\d+)?)\s*(?:g|grams?)\b/i)?.[1]
  const max = per !== 'serving' ? 100 : portionGrams ? Number(portionGrams.replace(',', '.')) : 1000
  if (!(kcal >= 0 && kcal <= Math.min(max * 10, 10000)) || macros.some((g) => g !== null && !(g >= 0 && g <= max))) return null
  if (kj !== null && (!(kj >= 0) || Math.abs(kj / 4.184 - kcal) > Math.max(10, kcal * 0.25))) return null
  if ((protein ?? 0) + (carbs ?? 0) + (fat ?? 0) > max * 1.05) return null
  if ((fat ?? 0) * 9 + (protein ?? 0) * 4 > kcal * 1.3 + 10) return null
  return {
    source: 'off', external_id: code, name: name.slice(0, 150), brand: brands(p.brands).slice(0, 100) || null,
    serving: serving.slice(0, 100), kcal, protein, carbs, fat,
  }
}

export function parseFoodFacts(raw: unknown) {
  const response = record(raw)
  const products = Array.isArray(response.hits) ? response.hits : Array.isArray(response.products) ? response.products : [response.product]
  return products.map(product).filter((food): food is Food => food !== null)
}

/** Explicit submits only. The bundled iPhone app uses the web deployment's endpoint. */
export async function searchPackaged(query: string): Promise<Food[]> {
  const url = new URL('/api/food', isNativeApp ? brand.webUrl : location.origin)
  url.searchParams.set('q', query)
  const response = await fetch(url, {
    credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(10000),
  })
  if (response.status === 404) return []
  if (response.status === 429) throw new Error('Please wait a minute before searching again.')
  if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) throw new Error('Open Food Facts is unavailable. Try again later.')
  return parseFoodFacts(await response.json())
}

export function matchesFood(food: Food, query: string) {
  const label = `${food.name} ${food.brand ?? ''}`.toLowerCase()
  return query.toLowerCase().trim().split(/\s+/).every((word) => label.includes(word) || (word.length > 2 && word.endsWith('s') && label.includes(word.slice(0, -1))))
}

export async function commonFoods(): Promise<Food[]> {
  return (await import('../config/usda.json')).default as Food[]
}
