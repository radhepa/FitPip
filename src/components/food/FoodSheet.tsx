import { useState } from 'react'
import { copyMeal, deleteFood, listFoodDay, listSavedFoods, saveFood, type FoodInput } from '../../data/food'
import { commonFoods, matchesFood, searchPackaged } from '../../data/foodSearch'
import { errorMessage } from '../../data/unwrap'
import { useAsync } from '../../hooks/useAsync'
import { foodTotals, MACROS, portionLabel, rounded, shiftDay } from '../../lib/food'
import { MEALS, type Food, type FoodEntry, type Meal } from '../../types/db'
import { Button } from '../Button'
import { ErrorBanner } from '../feedback'
import { selectAll } from '../fx'
import { BackIcon, ChevronIcon, CopyIcon, PlusIcon, TrashIcon } from '../icons'
import { Sheet } from '../Sheet'
import { SourceCredit } from './SourceCredit'

export type FoodAction = { quick: true } | { meal: Meal; entry?: FoodEntry }

interface Props {
  action: FoodAction
  day: string
  onClose: () => void
  onSaved: (deleted?: FoodEntry) => void
}

const blank: Food = { name: '', brand: null, serving: '1 serving', kcal: 0, carbs: null, fat: null, protein: null, source: 'custom', external_id: null }
const quick: Food = { ...blank, name: 'Quick add', source: 'quick' }
const mealNow = (): Meal => {
  const hour = new Date().getHours()
  return hour < 11 ? 'breakfast' : hour < 16 ? 'lunch' : hour < 21 ? 'dinner' : 'snack'
}

export function FoodSheet({ action, day, onClose, onSaved }: Props) {
  const editing = 'entry' in action ? action.entry : undefined
  const [food, setFood] = useState<Food | FoodEntry | undefined>('quick' in action ? quick : editing)
  const [meal, setMeal] = useState(() => 'meal' in action ? action.meal : mealNow())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const title = editing ? 'Edit entry' : !food ? `Add to ${meal}` : food.source === 'quick' ? 'Quick add' : food === blank ? 'My own food' : 'Log food'

  async function write(save: () => Promise<void>, deleted?: FoodEntry) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await save()
      onSaved(deleted)
    } catch (e) {
      setError(errorMessage(e))
      setBusy(false)
    }
  }

  return (
    <Sheet open title={title} onClose={() => !busy && onClose()}
      footer={food && <>
        {error && <p className="mb-2 text-sm text-danger" role="alert">{error}</p>}
        <Button variant="primary" block type="submit" form="food-entry" disabled={busy}>{editing ? 'Save changes' : 'Add food'}</Button>
      </>}>
      {!food && <ErrorBanner error={error} />}
      {!food ? (
        <Picker meal={meal} day={day} choose={setFood} disabled={busy}
          log={(entry) => write(() => saveFood({ ...entry, eaten_on: day, meal }))}
          copy={(foods) => write(() => copyMeal(foods, day))} />
      ) : (
        <>
          {!editing && !('quick' in action) && <button className="text-link mb-1" onClick={() => setFood(undefined)}><BackIcon size="size-4" /> All foods</button>}
          <EntryForm food={food} meal={meal} setMeal={setMeal} day={day} existing={!!editing}
            save={(input) => write(() => saveFood(input, editing))} />
          {editing && <Button variant="ghost" className="mt-2 text-danger" disabled={busy} onClick={() => write(() => deleteFood(editing.id), editing)}><TrashIcon /> Delete entry</Button>}
        </>
      )}
    </Sheet>
  )
}

interface PickerProps {
  meal: Meal
  day: string
  disabled: boolean
  choose: (food: Food) => void
  log: (entry: FoodEntry) => void
  copy: (entries: FoodEntry[]) => void
}

function Picker({ meal, day, disabled, choose, log, copy }: PickerProps) {
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<'recent' | 'frequent'>('recent')
  const [online, setOnline] = useState<Food[] | null>(null)
  const [searching, setSearching] = useState(false)
  const [message, setMessage] = useState('')
  const saved = useAsync(listSavedFoods, [], { cacheKey: 'saved-foods' })
  const common = useAsync(commonFoods, [], { cacheKey: 'common-foods' })
  const yesterday = shiftDay(day, -1)
  const previous = useAsync(() => listFoodDay(yesterday), [yesterday], { cacheKey: 'food:' + yesterday })
  const copyable = previous.data?.filter((entry) => entry.meal === meal) ?? []
  const term = query.trim()
  const history = saved.data?.[term ? 'recent' : tab].filter((f) => matchesFood(f, term)) ?? []
  const basics = common.data?.filter((f) => matchesFood(f, term)).slice(0, term ? 20 : 8) ?? []

  async function search() {
    if (!term || searching) return
    setSearching(true)
    setMessage('')
    try {
      const results = await searchPackaged(term)
      setOnline(results)
      if (!results.length) setMessage('No matches with usable calories. Try another name or add your own food.')
    } catch (e) {
      setMessage(e instanceof TypeError || e instanceof DOMException ? 'Online search is unavailable. You can still log foods below.' : errorMessage(e))
    } finally {
      setSearching(false)
    }
  }

  function list(foods: Food[]) {
    return foods.map((food, index) => {
      const saved = 'id' in food ? food as FoodEntry : null
      const servings = saved?.servings ?? 1
      return (
        <div key={index} className="flex items-center gap-2 border-t border-line">
          <button className="food-row pressable flex-1 border-0" disabled={disabled} onClick={() => choose(food)}>
            <span className="min-w-0 flex-1">
              <span className="block font-bold wrap-anywhere">{food.name}</span>
              <span className="block text-sm text-muted wrap-anywhere">{food.brand && food.brand + ' · '}{portionLabel(food, servings)}</span>
            </span>
            <span className="text-sm font-bold">{rounded(food.kcal * servings)} kcal</span>
            {!saved && <ChevronIcon size="size-4 text-muted" />}
          </button>
          {saved && <button className="icon-button text-accent" aria-label={`Log ${food.name} again`} disabled={disabled} onClick={() => log(saved)}><PlusIcon /></button>}
        </div>
      )
    })
  }

  return (
    <>
      <form onSubmit={(e) => { e.preventDefault(); void search() }}>
        <input type="search" className="field" placeholder="Search foods or type a barcode" aria-label="Food or barcode" maxLength={100} value={query}
          readOnly={searching} onChange={(e) => { setQuery(e.target.value); setOnline(null); setMessage('') }} />
        {term && <Button variant="primary" block className="mt-2" type="submit" disabled={searching}>{searching ? 'Searching…' : 'Search Open Food Facts'}</Button>}
        {message && <p role="status" className="my-2 text-sm text-muted">{message}</p>}
      </form>
      <div className="my-3 flex gap-2">
        <Button className="flex-1 px-1" onClick={() => choose(quick)}>Quick add</Button>
        <Button className="flex-1 px-1" onClick={() => choose(blank)}>My own food</Button>
      </div>
      <ErrorBanner error={saved.error || common.error} />
      {!!online?.length && (
        <section>
          <p className="my-2 text-sm text-muted">Check portions and nutrients against the package.</p>
          <SourceCredit foods={online} />
          {list(online)}
        </section>
      )}
      {!term && copyable.length > 0 && (
        <button className="text-link mb-2" disabled={disabled} onClick={() => copy(copyable)}>
          <CopyIcon /> Copy previous day’s {meal} · {rounded(foodTotals(copyable).kcal)} kcal
        </button>
      )}
      {!term && !!saved.data?.recent.length && (
        <div className="segmented mb-2">
          {(['recent', 'frequent'] as const).map((key) =>
            <button key={key} className="min-h-11 capitalize" aria-pressed={tab === key} onClick={() => setTab(key)}>{key}</button>)}
        </div>
      )}
      {history.length > 0 && (
        <section>
          {term && <h3 className="my-2 font-bold">Your foods</h3>}
          {list(history.slice(0, 20))}
          <SourceCredit foods={history.slice(0, 20)} />
        </section>
      )}
      {!term && tab === 'frequent' && !history.length && <p className="text-sm text-muted">Foods you log more than once will appear here.</p>}
      {basics.length > 0 && (
        <section>
          <h3 className="my-2 font-display font-extrabold">Common foods</h3>
          {list(basics)}
          <SourceCredit foods={basics} />
        </section>
      )}
    </>
  )
}

interface FormProps {
  food: Food | FoodEntry
  meal: Meal
  setMeal: (meal: Meal) => void
  day: string
  existing: boolean
  save: (input: FoodInput) => void
}

const number = (value: string) => /^\d*([.,]\d*)?$/.test(value) && value !== '' ? Number(value.replace(',', '.')) : NaN

function EntryForm({ food, meal, setMeal, day, existing, save }: FormProps) {
  const minimal = food.source === 'quick'
  const imported = food.source === 'usda' || food.source === 'off'
  const measured = imported && (food.serving === '100 g' || food.serving === '100 ml')
  const unit = measured ? 100 : 1
  const [portion, setPortion] = useState(String(Number((('servings' in food ? food.servings : 1) * unit).toFixed(6))))
  const [calories, setCalories] = useState(food === blank || food === quick ? '' : String(food.kcal))
  const servings = number(portion) / unit
  const kcal = number(calories)
  const total = kcal * servings

  return (
    <form id="food-entry" className="grid grid-cols-1 gap-3" onSubmit={(e) => {
      e.preventDefault()
      const data = new FormData(e.currentTarget)
      const value = (key: string) => String(data.get(key) ?? '').trim()
      const macro = (key: string) => value(key) ? number(value(key)) : null
      save({
        ...food, meal, servings, kcal, eaten_on: value('day') || day,
        ...(!minimal && !imported && {
          name: value('name'), brand: value('brand') || null, serving: value('serving'),
          protein: macro('protein'), carbs: macro('carbs'), fat: macro('fat'),
        }),
      })
    }}>
      <div className="segmented max-[380px]:grid max-[380px]:grid-cols-2" role="group" aria-label="Meal">
        {MEALS.map((key) => <button className="min-h-11 px-1 capitalize" type="button" key={key} aria-pressed={key === meal} onClick={() => setMeal(key)}>{key}</button>)}
      </div>
      {existing && <label>Date<input className="field" type="date" name="day" required defaultValue={day} /></label>}
      {imported ? (
        <div>
          <h3 className="font-display text-xl font-extrabold wrap-anywhere">{food.name}</h3>
          <p className="text-muted wrap-anywhere">{food.brand && food.brand + ' · '}{rounded(food.kcal)} kcal per {food.serving}</p>
        </div>
      ) : !minimal && (
        <>
          <label>Food name<input name="name" className="field" required maxLength={150} defaultValue={food.name} /></label>
          <div className="flex gap-3">
            <label className="flex-1">Brand (optional)<input name="brand" className="field" maxLength={100} defaultValue={food.brand ?? ''} /></label>
            <label className="flex-1">One serving<input name="serving" className="field" required maxLength={100} defaultValue={food.serving} onFocus={selectAll} /></label>
          </div>
        </>
      )}
      <div className="flex gap-3">
        {!imported && <label className="flex-1">{minimal ? 'Calories (kcal)' : 'Kcal per serving'}<input className="field" inputMode="decimal" required value={calories} onFocus={selectAll} onChange={(e) => setCalories(e.target.value)} /></label>}
        {!minimal && <label className="flex-1">{measured ? `Amount (${food.serving.slice(4)})` : 'Servings'}<input className="field" inputMode="decimal" required value={portion} onFocus={selectAll} onChange={(e) => setPortion(e.target.value)} /></label>}
      </div>
      {!minimal && !imported && (
        <fieldset className="min-w-0">
          <legend>Grams per serving (optional)</legend>
          <div className="mt-1 flex gap-2">
            {MACROS.map((key) => <label className="min-w-0 flex-1 text-sm text-muted capitalize" key={key}>{key}
              <input name={key} inputMode="decimal" className="field px-2 text-base" defaultValue={food[key] ?? ''} onFocus={selectAll} />
            </label>)}
          </div>
        </fieldset>
      )}
      {!minimal && Number.isFinite(total) && total >= 0 && (
        <div className="rounded-2xl bg-surface-2 p-3 text-center">
          <p className="font-display text-xl font-extrabold">{rounded(total)} kcal</p>
          {imported && <p className="text-sm text-muted">{MACROS.map((k) => `${food[k] == null ? '—' : rounded(food[k] * servings) + ' g'} ${k}`).join(' · ')}</p>}
        </div>
      )}
      {imported && <SourceCredit foods={[food]} />}
    </form>
  )
}
