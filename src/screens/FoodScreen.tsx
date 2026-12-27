import { useState } from 'react'
import { Button } from '../components/Button'
import { ErrorBanner, Loading } from '../components/feedback'
import { FoodSheet, type FoodAction } from '../components/food/FoodSheet'
import { SourceCredit } from '../components/food/SourceCredit'
import { selectAll } from '../components/fx'
import { BackIcon, ChevronIcon, MoonIcon, PencilIcon, PlusIcon } from '../components/icons'
import { PageHeader } from '../components/PageHeader'
import { ProgressRing } from '../components/ProgressRing'
import { Sheet } from '../components/Sheet'
import { UndoToast } from '../components/UndoToast'
import { listFoodDay, saveFood } from '../data/food'
import { errorMessage } from '../data/unwrap'
import { useAsync } from '../hooks/useAsync'
import { useSettings } from '../hooks/useSettings'
import { useToday } from '../hooks/useToday'
import { dateMs } from '../lib/bodyWeight'
import { foodTotals, MACROS, portionLabel, rounded, shiftDay } from '../lib/food'
import { MEALS, type FoodEntry, type Meal } from '../types/db'

export function FoodScreen() {
  const { calorieTracking, calorieGoal, setCalorieTracking } = useSettings()
  const [error, setError] = useState('')
  if (calorieTracking === undefined) return <Loading />
  if (calorieTracking === 'on' && calorieGoal) return <Diary goal={calorieGoal} />
  return (
    <div className="mx-auto max-w-lg">
      <PageHeader back title="Food diary" />
      <div className="card card-hero p-5">
        {calorieTracking === 'on' ? <GoalForm /> : (
          <>
            <h2 className="font-display text-xl font-extrabold">Calorie tracking is off</h2>
            <p className="my-3">Turn it on to see your diary and log meals. You can turn it off again in Settings.</p>
            <Button block variant="primary" onClick={() => setCalorieTracking('on').catch((e) => setError(errorMessage(e)))}>Turn on calorie tracking</Button>
            <ErrorBanner error={error} />
          </>
        )}
      </div>
    </div>
  )
}

function GoalForm({ onDone }: { onDone?: () => void }) {
  const { calorieGoal, setCalorieGoal } = useSettings()
  const [value, setValue] = useState(String(calorieGoal ?? ''))
  const [error, setError] = useState('')
  const goal = Number(value)
  return (
    <form className="grid grid-cols-1 gap-3" onSubmit={async (e) => {
      e.preventDefault()
      try {
        await setCalorieGoal(goal)
        onDone?.()
      } catch (err) {
        setError(errorMessage(err))
      }
    }}>
      {!onDone && <h2 className="font-display text-xl font-extrabold">Set your daily goal</h2>}
      <label className="font-bold">Calories per day (kcal)
        <input className="field mt-1 font-display text-xl" inputMode="numeric" required maxLength={5} value={value} onFocus={selectAll} onChange={(e) => setValue(e.target.value)} />
      </label>
      {goal > 0 && goal < 1200 && <p className="text-sm">Consider checking this goal with a healthcare professional.</p>}
      <ErrorBanner error={error} />
      <Button variant="primary" type="submit" disabled={!/^\d+$/.test(value) || goal <= 0}>Save goal</Button>
    </form>
  )
}

function Diary({ goal }: { goal: number }) {
  const today = useToday()
  const [selected, setSelected] = useState<string | null>(null)
  const day = selected ?? today
  const [undo, setUndo] = useState<FoodEntry | null>(null)
  const [error, setError] = useState('')
  const [action, setAction] = useState<FoodAction | null>(null)
  const [editingGoal, setEditingGoal] = useState(false)
  const rows = useAsync(() => listFoodDay(day), [day], { cacheKey: 'food:' + day })
  const foods = rows.data?.filter((entry) => entry.eaten_on === day) ?? []
  const date = new Date(dateMs(day)).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })

  function move(to: string) {
    setSelected(to === today ? null : to)
    setUndo(null)
  }

  function refresh(deleted?: FoodEntry) {
    setAction(null)
    setUndo(deleted ?? null)
    setError('')
    rows.reload()
  }

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader back title="Food diary" action={
        <Button size="sm" className="min-h-11" variant="primary" onClick={() => setAction({ quick: true })}><PlusIcon /> Quick add</Button>
      } />
      <div className="mb-3 flex items-center justify-between">
        <button className="icon-button" aria-label="Previous day" onClick={() => move(shiftDay(day, -1))}><BackIcon /></button>
        <button className="min-h-11 text-center leading-tight" onClick={() => move(today)} disabled={day === today}>
          <span className="block font-display font-extrabold">{day === today ? 'Today' : date}</span>
          <span className={day === today ? 'text-sm text-muted' : 'text-sm font-bold text-accent'}>{day === today ? date : 'Back to today'}</span>
        </button>
        <button className="icon-button" aria-label="Next day" onClick={() => move(shiftDay(day, 1))}><ChevronIcon /></button>
      </div>
      <ErrorBanner error={error || rows.error} onRetry={rows.reload} />
      {!rows.data && rows.loading ? <Loading /> : (
        <>
          <Summary goal={goal} foods={foods} edit={() => setEditingGoal(true)} />
          <div className="mt-4 grid grid-cols-1 gap-3">
            {MEALS.map((meal) => {
              const items = foods.filter((food) => food.meal === meal)
              return (
                <section className="card px-4 py-1.5" key={meal}>
                  <div className="flex min-h-13 items-center gap-3">
                    <MealIcon meal={meal} />
                    <h2 className="flex-1 font-display text-lg font-extrabold capitalize">{meal}</h2>
                    {items.length > 0 && <span className="text-sm font-bold text-muted">{rounded(foodTotals(items).kcal)} kcal</span>}
                    <button className="icon-button text-accent" aria-label={`Add to ${meal}`} onClick={() => setAction({ meal })}><PlusIcon /></button>
                  </div>
                  {items.map((food) => (
                    <button key={food.id} className="food-row pressable" onClick={() => setAction({ meal, entry: food })}>
                      <span className="min-w-0 flex-1">
                        <span className="block font-bold wrap-anywhere">{food.name}</span>
                        <span className="block text-sm text-muted wrap-anywhere">{food.brand && food.brand + ' · '}{portionLabel(food, food.servings)}</span>
                      </span>
                      <span>{rounded(food.kcal * food.servings)} kcal</span>
                      <ChevronIcon size="size-4 text-muted" />
                    </button>
                  ))}
                </section>
              )
            })}
          </div>
          <SourceCredit foods={foods} />
        </>
      )}
      {editingGoal && <Sheet title="Daily goal" open onClose={() => setEditingGoal(false)}><GoalForm onDone={() => setEditingGoal(false)} /></Sheet>}
      {action && <FoodSheet action={action} day={day} onClose={() => setAction(null)} onSaved={refresh} />}
      {undo && <UndoToast key={undo.id} message="Entry deleted" onExpire={() => setUndo(null)} onUndo={async () => {
        setUndo(null)
        try {
          await saveFood(undo, undo)
          refresh()
        } catch (e) {
          setError(errorMessage(e))
        }
      }} />}
    </div>
  )
}

function Summary({ foods, goal, edit }: { foods: FoodEntry[]; goal: number; edit: () => void }) {
  const totals = foodTotals(foods)
  const left = goal - Math.round(totals.kcal)
  return (
    <section className="card card-hero p-4">
      <div className="flex items-center justify-evenly gap-4">
        <ProgressRing size={120} stroke={10} value={totals.kcal / goal}>
          <div>
            <div className={`font-display font-extrabold ${totals.kcal >= 10000 ? 'text-base' : 'text-3xl'}`}>{rounded(totals.kcal)}</div>
            <p className="text-sm font-bold text-muted">kcal eaten</p>
          </div>
        </ProgressRing>
        <div className="min-w-0">
          <p className="font-display text-3xl font-extrabold wrap-anywhere">{rounded(Math.abs(left))}</p>
          <p className="font-semibold">{left < 0 ? 'kcal over goal' : 'kcal left'}</p>
          <button className="flex min-h-11 items-center gap-1.5 text-sm font-bold text-muted" onClick={edit} aria-label="Edit daily goal">
            Goal {rounded(goal)} <PencilIcon size="size-4" />
          </button>
        </div>
      </div>
      <div className="mt-4 flex border-t border-current/10 pt-3 text-center">
        {MACROS.map((key) => (
          <div key={key} className="min-w-0 flex-1">
            <p className="text-sm font-bold text-muted capitalize"><span className={`food-dot ${key}`} />{key}</p>
            <p className="font-display text-lg font-extrabold wrap-anywhere">{foods.length > 0 && foods.every((food) => food[key] === null) ? '—' : rounded(totals[key]) + ' g'}</p>
          </div>
        ))}
      </div>
      {totals.incomplete && <p className="mt-1 text-center text-sm text-muted">Only known macros are included.</p>}
    </section>
  )
}

function MealIcon({ meal }: { meal: Meal }) {
  const colors = { breakfast: 'var(--cat-combat)', lunch: 'var(--cat-cardio)', dinner: 'var(--cat-yoga)', snack: 'var(--cat-stretch)' }
  return (
    <span style={{ color: colors[meal] }} aria-hidden="true">
      {meal === 'dinner' ? <MoonIcon /> : (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          {meal === 'breakfast' && <path d="M2 17h20M5 21h14M6 17a6 6 0 0 1 12 0M12 4v3M3 8l2 2M21 8l-2 2" />}
          {meal === 'lunch' && <><circle cx="12" cy="12" r="5" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5" /></>}
          {meal === 'snack' && <path d="M12 8c-6-4-11 1-8 8s6 5 8 5 5 2 8-5-2-12-8-8Zm0 0c0-3-1-4-2-5m2 4c1-4 3-5 6-5-1 3-2 5-6 5Z" />}
        </svg>
      )}
    </span>
  )
}
