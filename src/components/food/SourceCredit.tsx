import type { Food } from '../../types/db'

export function SourceCredit({ foods }: { foods: Food[] }) {
  const usda = foods.some((f) => f.source === 'usda')
  const off = foods.some((f) => f.source === 'off')
  if (!usda && !off) return null
  return (
    <div className="mt-3 text-center text-sm text-muted [&_a]:underline">
      {usda && <p><a href="https://fdc.nal.usda.gov/" target="_blank" rel="noreferrer">USDA FoodData Central</a> · SR Legacy</p>}
      {off && <p>
        <a href="https://openfoodfacts.org" target="_blank" rel="noreferrer">Open Food Facts</a> contributors ·{' '}
        <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noreferrer">ODbL</a> /{' '}
        <a href="https://opendatacommons.org/licenses/dbcl/1-0/" target="_blank" rel="noreferrer">DbCL</a>
      </p>}
    </div>
  )
}
