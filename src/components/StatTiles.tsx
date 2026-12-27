import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { countOf, formatMinutes } from '../lib/format'
import type { WeekTotals } from '../lib/homeStats'
import type { WeightUnit } from '../types/db'
import { CountUp } from './CountUp'
import { ArrowDownIcon, ArrowUpIcon, FlameIcon, ScaleIcon } from './icons'
import { ProgressRing } from './ProgressRing'
import { StreakSheet, type StreakInfo } from './StreakSheet'

interface Props {
  streak: StreakInfo
  totals: WeekTotals
  /** `count` = weigh-ins so far: with only one, the change is still "new". */
  weight: { latest: number; change: number | null; count: number; unit: WeightUnit } | null
}

/** Three headline numbers: the week streak, this week (against the plan, if there is one) and body weight. */
export function StatTiles({ streak, totals, weight }: Props) {
  const [explaining, setExplaining] = useState(false)
  const planned = totals.plannedDays > 0
  const done = planned ? totals.plannedDaysDone : totals.workouts
  // With no plan there is no goal to show against, so the ring fills towards this week counting for the streak.
  const ring = planned ? done / totals.plannedDays : Math.min(1, totals.workouts / streak.minimum)
  const ringLabel = planned ? `${done} of ${countOf(totals.plannedDays, 'planned day')} done this week` : `${countOf(totals.workouts, 'workout')} this week`
  const lit = streak.weeks > 0 || streak.thisWeek >= streak.minimum

  return (
    <div className="card stat-grid grid-cols-3">
      <button
        type="button"
        className="cursor-pointer text-left"
        onClick={() => setExplaining(true)}
        aria-label={`${countOf(streak.weeks, 'week')} streak, ${streak.thisWeek} of ${streak.minimum} workouts this week. What counts?`}
      >
        <span className="flex items-center justify-between gap-1">
          <span className={lit ? 'icon-tile' : 'icon-tile !bg-surface-2 !text-muted'} style={{ '--tint': 'var(--cat-cardio)', '--tile': '2.25rem' } as CSSProperties}>
            <FlameIcon />
          </span>
          {/* This week's workouts towards keeping the streak. */}
          <span className="flex gap-1" aria-hidden="true">
            {Array.from({ length: streak.minimum }, (_, i) => (
              <span key={i} className="size-2 rounded-full bg-line-strong" style={i < streak.thisWeek ? { background: 'var(--cat-cardio)' } : undefined} />
            ))}
          </span>
        </span>
        <span className="block flex-1">
          <span className="block font-display text-[1.35rem] leading-tight font-extrabold">
            <CountUp value={streak.weeks} />
          </span>
          <span className="mt-1 block text-xs font-semibold text-muted">week streak</span>
        </span>
      </button>

      <Link to="/plan" className="items-start" aria-label={`${ringLabel}, ${formatMinutes(totals.activeSeconds)} active. Open the plan.`}>
        <ProgressRing value={ring} size={36} stroke={4} label={ringLabel}>
          <span className="text-[.7rem] font-extrabold">{planned ? `${done}/${totals.plannedDays}` : totals.workouts}</span>
        </ProgressRing>
        <div className="flex-1">
          <p className="font-display text-xl leading-tight font-extrabold">{formatMinutes(totals.activeSeconds)}</p>
          <p className="mt-1 text-xs font-semibold text-muted">this week</p>
        </div>
      </Link>

      <Link to="/weigh-in">
        {weight ? (
          <>
            <span
              className={`inline-flex w-fit items-center gap-0.5 rounded-full px-2 py-1 text-xs font-extrabold ${
                weight.change === null || weight.change === 0 ? 'bg-surface-2 text-muted' : 'bg-accent/15 text-accent'
              }`}
            >
              {weight.change !== null && weight.change < 0 && <ArrowDownIcon size="size-3.5" />}
              {weight.change !== null && weight.change > 0 && <ArrowUpIcon size="size-3.5" />}
              {weight.change === null ? (weight.count < 2 ? 'new' : '–') : Math.abs(weight.change)}
            </span>
            <div>
              <p className="font-display text-[1.35rem] leading-tight font-extrabold">
                <CountUp value={weight.latest} format={(n) => n.toFixed(1)} />
              </p>
              <p className="mt-1 text-xs font-semibold text-muted">{weight.unit} · 7 days</p>
            </div>
          </>
        ) : (
          <>
            <span className="icon-tile size-9"><ScaleIcon size="size-5" /></span>
            <div className="flex-1">
              <p className="font-display text-lg leading-[1.6875rem] font-extrabold">Weigh in</p>
              <p className="mt-1 text-xs font-semibold text-muted">Step on the scale</p>
            </div>
          </>
        )}
      </Link>
      <StreakSheet open={explaining} streak={streak} onClose={() => setExplaining(false)} />
    </div>
  )
}
