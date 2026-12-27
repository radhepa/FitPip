import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { listFoodDay } from '../../data/food'
import { getOpenSession } from '../../data/sessions'
import { errorMessage } from '../../data/unwrap'
import { useAsync } from '../../hooks/useAsync'
import { useSettings } from '../../hooks/useSettings'
import { useToday } from '../../hooks/useToday'
import { foodTotals, rounded } from '../../lib/food'
import { Button } from '../Button'
import { ChevronIcon } from '../icons'
import { ProgressRing } from '../ProgressRing'

/** Today is already behind RequireOnboarding. Keep the question out of workout setup too. */
export function CaloriesCard() {
  const { calorieTracking, calorieGoal, setCalorieTracking } = useSettings()
  const [banner, setBanner] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  async function choose(choice: 'on' | 'off') {
    try {
      await setCalorieTracking(choice)
      if (choice === 'on') navigate('/food')
      else setBanner(true)
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  if (calorieTracking === undefined) return null
  if (calorieTracking === 'on') return <TodayCalories goal={calorieGoal} />
  if (calorieTracking === 'off') return banner && (
    <div role="status" className="card flex items-center gap-2 py-2 pr-2 pl-4 text-sm">
      <span className="flex-1">You can turn on calorie tracking in <Link className="font-bold text-accent" to="/settings">Settings</Link> at any time.</span>
      <button className="icon-button" aria-label="Dismiss" onClick={() => setBanner(false)}>×</button>
    </div>
  )
  return <CalorieChoice choose={choose} error={error} />
}

function CalorieChoice({ choose, error }: { choose: (choice: 'on' | 'off') => void; error: string }) {
  const open = useAsync(getOpenSession, [], { cacheKey: 'today:open' })
  if (open.loading || open.error || open.data) return null
  return (
    <section className="card p-4">
      <h2 className="font-display text-lg leading-snug font-extrabold">Would you like to use our calorie tracker, or are you using another one?</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="primary" className="grow px-2" onClick={() => choose('on')}>Use FitPip’s</Button>
        <Button className="grow px-2" onClick={() => choose('off')}>I use another app</Button>
      </div>
      {error && <p role="alert">{error}</p>}
    </section>
  )
}

function TodayCalories({ goal }: { goal: number | null }) {
  const today = useToday()
  const { data, error } = useAsync(() => listFoodDay(today), [today], { cacheKey: 'food:' + today })
  const kcal = foodTotals(data?.filter((entry) => entry.eaten_on === today) ?? []).kcal
  return (
    <Link className="card pressable flex items-center gap-3 p-3" to="/food">
      <ProgressRing size={48} stroke={5} value={goal ? kcal / goal : 0}>
        <span className="text-xs font-bold">kcal</span>
      </ProgressRing>
      <div className="min-w-0 flex-1">
        <h2 className="font-display font-extrabold">Food diary</h2>
        <p className="text-sm text-muted">{error ? 'Open diary' : !goal ? 'Set a daily goal' : `${data ? rounded(kcal) : '…'} of ${rounded(goal)} kcal today`}</p>
      </div>
      <ChevronIcon size="size-5" />
    </Link>
  )
}
