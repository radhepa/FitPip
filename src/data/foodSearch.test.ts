import { describe, expect, it } from 'vitest'
import { commonFoods, matchesFood, parseFoodFacts } from './foodSearch'
// Recorded on world.openfoodfacts.net. Unused fields and other search hits omitted.
// https://world.openfoodfacts.org/product/80177173 and /product/3017620422003
// Open Food Facts contributors, ODbL 1.0 / DbCL 1.0 (https://world.openfoodfacts.org/terms-of-use).
import { search, barcode } from './foodFacts.fixture.json'

describe('Open Food Facts', () => {
  const hit = search.products[0]
  const parse = (nutriments: object, serving_size?: string) => parseFoodFacts({ product: { ...hit, serving_size, nutriments } })

  it('uses serving values from full-text search and the explicit v3 barcode basis', () => {
    expect(parseFoodFacts(search)[0]).toMatchObject({ serving: '15 g', kcal: 80.8, protein: 0.945, carbs: 8.62, fat: 4.63 })
    expect(parseFoodFacts(barcode)[0]).toMatchObject({ external_id: '3017620422003', serving: '100 g', kcal: 539, protein: 6.3, fat: 30.9 })
  })

  it('uses 100 g if the portion is missing and never fills a portion with macros per 100 g', () => {
    expect(parse(hit.nutriments)[0]).toMatchObject({ serving: '100 g', kcal: 539 })
    expect(parse({ ...hit.nutriments, fat_serving: undefined }, hit.serving_size)[0].fat).toBeNull()
    expect(parse({ energy_serving: 200 })).toEqual([])
    expect(parse({ ...hit.nutriments, 'energy-kcal_serving': 3000 }, hit.serving_size)).toEqual([])
    const { product } = barcode
    const set = product.nutrition.aggregated_set
    expect(parseFoodFacts({ product: { ...product, nutrition: { aggregated_set: { ...set, per: '100ml' } } } })[0].serving).toBe('100 ml')
  })

  it('reads the search service: brand tags, and per 100 ml for a drink', () => {
    const drink = { code: '0025293001503', brands: ['xx:silk'], product_name: 'Oat Milk', serving_size: '1 portion (240 ml)', nutriments: { 'energy-kcal_100g': 50, fat_100g: 2 } }
    expect(parseFoodFacts({ hits: [drink] })).toEqual([{ source: 'off', external_id: '0025293001503', name: 'Oat Milk', brand: 'silk', serving: '100 ml', kcal: 50, protein: null, carbs: null, fat: 2 }])
  })

  it('distinguishes kilojoules, zero, unknown and invalid data', () => {
    expect(parse({ energy_100g: '418.4', fat_100g: 0 })[0]).toMatchObject({ kcal: 100, fat: 0, protein: null })
    for (const bad of [null, {}, { products: [null] }, { product: { ...hit, nutriments: {} } }]) expect(parseFoodFacts(bad)).toEqual([])
    for (const kcal of [-1, 'NaN', '', 10000]) expect(parse({ 'energy-kcal_100g': kcal })).toEqual([])
    expect(parse({ 'energy-kcal_100g': 0, fat_100g: 70 })).toEqual([])
    expect(parse({ 'energy-kcal_100g': 20, carbohydrates_100g: 120 })).toEqual([])
    expect(parse({ 'energy-kcal_100g': 20, energy_100g: 1000 })).toEqual([])
  })
})

it('finds everyday foods and USDA portions locally', async () => {
  const foods = await commonFoods()
  for (const query of ['chicken breast', 'rice', 'bananas']) expect(foods.some((f) => matchesFood(f, query))).toBe(true)
  for (const food of foods) expect(food.kcal).toBeGreaterThanOrEqual(0)
  const banana = foods.filter((f) => matchesFood(f, 'banana'))
  expect(banana[0].kcal).toBeCloseTo(banana[1].kcal * 1.18)
})
