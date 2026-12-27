// USDA Agricultural Research Service, FoodData Central, SR Legacy (CC0).
// https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_json_2018-04.zip
// Unzip, then node scripts/build-foods.mjs <path to the extracted .json>
import { readFileSync, writeFileSync } from 'node:fs'

const { SRLegacyFoods } = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const foods = new Map(SRLegacyFoods.map((food) => [food.fdcId, food]))

// FDC id, shorter display name, optional USDA household measure. Never infer weights.
const picks = [
  [171477, 'Chicken breast, roasted', 'cup, chopped or diced'],
  [168878, 'White rice, cooked', 'cup'],
  [173944, 'Banana', 'medium'],
  [173424, 'Egg, hard-boiled', 'large'],
  [170894, 'Greek yogurt, plain nonfat', 'container'],
  [173904, 'Rolled oats, dry', 'cup'],
  [171077, 'Chicken breast, skinless, raw'],
  [172388, 'Chicken thigh, roasted, meat only'],
  [171496, 'Turkey breast, roasted, meat only'],
  [171794, 'Ground beef, 90% lean, browned'],
  [174030, 'Ground beef, 90% lean, raw'],
  [168250, 'Pork tenderloin, lean, roasted'],
  [175168, 'Atlantic salmon, farmed, cooked'],
  [175167, 'Atlantic salmon, farmed, raw'],
  [171956, 'Atlantic cod, cooked'],
  [173709, 'Light tuna, canned in water, drained'],
  [175180, 'Shrimp, cooked'],
  [172187, 'Egg, scrambled', 'large'],
  [171287, 'Egg, raw', 'large'],
  [172183, 'Egg white, raw', 'large'],
  [173177, 'Whey protein isolate powder'],
  [173181, 'Soy protein powder'],
  [172475, 'Tofu, firm, raw'],
  [168411, 'Edamame, cooked'],
  [173735, 'Black beans, boiled'],
  [175194, 'Red kidney beans, boiled'],
  [173757, 'Chickpeas, boiled'],
  [172421, 'Lentils, boiled'],
  [174289, 'Hummus'],
  [171265, 'Whole milk', 'cup'],
  [171267, '2% milk', 'cup'],
  [171269, 'Skim milk', 'cup'],
  [174832, 'Almond milk, unsweetened'],
  [171304, 'Greek yogurt, plain whole milk'],
  [172182, 'Cottage cheese, 2%'],
  [173414, 'Cheddar cheese'],
  [170847, 'Mozzarella cheese, part skim'],
  [169704, 'Brown rice, cooked', 'cup'],
  [168877, 'White rice, dry'],
  [169703, 'Brown rice, dry'],
  [168917, 'Quinoa, cooked'],
  [169737, 'Pasta, cooked'],
  [169736, 'Pasta, dry'],
  [173905, 'Oatmeal, cooked with water'],
  [171646, 'Granola, homemade'],
  [172688, 'Whole wheat bread', 'slice'],
  [174924, 'White bread', 'slice'],
  [175049, 'Plain bagel'],
  [175036, 'Corn tortilla'],
  [167535, 'Flour tortilla'],
  [170093, 'Potato, baked with skin'],
  [170438, 'Potato, boiled without skin'],
  [168483, 'Sweet potato, baked flesh'],
  [169999, 'Sweet corn, boiled'],
  [171688, 'Apple with skin', 'medium'],
  [171711, 'Blueberries', 'cup'],
  [167762, 'Strawberries', 'cup, sliced'],
  [167755, 'Raspberries'],
  [174683, 'Grapes'],
  [169097, 'Orange', 'fruit'],
  [169118, 'Pear'],
  [169124, 'Pineapple'],
  [169910, 'Mango'],
  [167765, 'Watermelon'],
  [168153, 'Kiwi'],
  [171705, 'Avocado'],
  [170379, 'Broccoli, raw'],
  [169967, 'Broccoli, boiled'],
  [169986, 'Cauliflower, raw'],
  [170393, 'Carrot, raw'],
  [170457, 'Tomato, raw'],
  [168409, 'Cucumber with peel'],
  [168462, 'Spinach, raw'],
  [168421, 'Kale, raw'],
  [169247, 'Romaine lettuce'],
  [170108, 'Red bell pepper, raw'],
  [170000, 'Onion, raw'],
  [169230, 'Garlic, raw'],
  [169251, 'White mushrooms, raw'],
  [168389, 'Asparagus, raw'],
  [169961, 'Green beans, raw'],
  [174266, 'Peanut butter, smooth'],
  [170567, 'Almonds', 'oz'],
  [170187, 'Walnuts'],
  [170162, 'Cashews, raw'],
  [170554, 'Chia seeds, dried'],
  [171413, 'Olive oil', 'tablespoon'],
  [173410, 'Salted butter', 'tbsp'],
  [171009, 'Mayonnaise'],
  [174277, 'Soy sauce'],
  [169640, 'Honey', 'tbsp'],
  [169655, 'Sugar', 'tsp'],
  [171890, 'Coffee, brewed', 'cup'],
  [171917, 'Green tea, brewed'],
  [169098, 'Orange juice, fresh'],
]

const rows = picks.flatMap(([id, name, measure]) => {
  const { foodNutrients, foodPortions } = foods.get(id)
  function row(serving, grams) {
    const [kcal, protein, carbs, fat] = [1008, 1003, 1005, 1004].map((key) => {
      const { amount } = foodNutrients.find((n) => n.nutrient.id === key)
      return Number((amount * grams / 100).toFixed(4))
    })
    return { name, brand: null, serving, kcal, protein, carbs, fat, source: 'usda', external_id: String(id) }
  }
  const base = row('100 g', 100)
  if (!measure) return [base]
  const { gramWeight } = foodPortions.find((p) => p.amount === 1 && p.modifier.split(' (')[0] === measure)
  return [row(`1 ${measure} (${gramWeight} g)`, gramWeight), base]
})
writeFileSync('src/config/usda.json', '[\n  ' + rows.map((r) => JSON.stringify(r)).join(',\n  ') + '\n]\n')
