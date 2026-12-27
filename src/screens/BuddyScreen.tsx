import type { CSSProperties } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { BuddyCircle, DayStrip } from '../components/buddies/BuddyCircle'
import { Commitment } from '../components/buddies/Commitment'
import { StaleNotice } from '../components/buddies/StaleNotice'
import { CategoryTile } from '../components/CategoryTile'
import { EmptyState, ErrorBanner, Loading } from '../components/feedback'
import { PageHeader } from '../components/PageHeader'
import { getBuddy } from '../data/groups'
import { useAuth } from '../hooks/useAuth'
import { isRefusal, useServerData } from '../hooks/useServerData'
import { CATEGORY_INFO } from '../lib/activity'
import { dateMs } from '../lib/bodyWeight'
import { countOf, formatDate, formatDuration, formatEntry, formatSet, sessionDurationMs, sessionTitle } from '../lib/format'
import { memberStatus, STATUS_LABEL } from '../lib/groups'
import { lengthUnitFor } from '../lib/units'
import type { Category } from '../types/db'
import type { BuddyProfile, BuddyWorkout } from '../types/groups'

/** A buddy's schedule, punishment, recent workouts and best lifts. */
export function BuddyScreen() {
  const { session } = useAuth()
  return session?.guest ? <Navigate to="/buddies" replace /> : <Loaded />
}

function Loaded() {
  const { id = '', userId = '' } = useParams()
  const { data, error, loading, reload } = useServerData(`buddy:${id}:${userId}`, () => getBuddy(id, userId))
  const backTo = `/buddies/${id}`

  if (!data || isRefusal(error)) {
    return (
      <>
        <PageHeader back backTo={backTo} title="Buddy" />
        {loading ? <Loading /> : isRefusal(error) ? <EmptyState title="You can’t see this person">They may have left the group.</EmptyState> : <ErrorBanner error={error} onRetry={reload} />}
      </>
    )
  }
  const { member, workouts, bests, weight_unit: unit } = data
  const status = memberStatus({ status: 'active' }, member)

  return (
    <div className="grid grid-cols-1 gap-7">
      <div>
        <PageHeader back backTo={backTo} title={member.is_me ? 'You' : member.name} subtitle={member.is_me ? 'What your group sees' : STATUS_LABEL[status]} action={<BuddyCircle member={member} status={status} size={72} />} />
        <StaleNotice error={error} onRetry={reload} />
        {member.days.length > 0 && (
          <section className="card p-4">
            <h2 className="mb-3 font-display text-lg font-extrabold">Last two weeks</h2>
            <DayStrip days={member.days} />
            {!member.is_me && member.days.some((d) => d.status === 'missed') && <p className="mt-3 text-xs text-muted">A miss may just be a phone that hasn’t synced yet. It clears itself when it does.</p>}
          </section>
        )}
      </div>

      <section>
        <div className="section-heading"><h2>Schedule</h2></div>
        <Commitment member={member} />
      </section>

      <section>
        <div className="section-heading"><h2>Best lifts</h2></div>
        {bests.length === 0 ? <p className="card card-pad text-sm text-muted">No weighted lifts logged yet.</p> : (
          <ul className="card m-0 list-none divide-y divide-line px-4 py-1">
            {bests.map((best) => (
              <li key={best.exercise} className="flex items-baseline justify-between gap-3 py-2.5">
                <span className="min-w-0">
                  <span className="block font-bold break-words">{best.exercise}</span>
                  <span className="block text-xs text-muted">{formatDate(dateMs(best.date.slice(0, 10)))}</span>
                </span>
                <span className="shrink-0 font-display text-lg font-extrabold">{formatSet(best, unit)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <div className="section-heading"><h2>Recent workouts</h2></div>
        {workouts.length === 0 && <p className="card card-pad text-sm text-muted">No finished workouts yet.</p>}
        <div className="grid grid-cols-1 gap-2.5">
          {workouts.map((workout, i) => <Workout key={workout.id} workout={workout} profile={data} open={i === 0} />)}
        </div>
      </section>
    </div>
  )
}

function Workout({ workout, profile, open }: { workout: BuddyWorkout; profile: BuddyProfile; open: boolean }) {
  const sets = workout.exercises.reduce((n, e) => n + e.sets.length, 0)
  return (
    <details className="card p-4" open={open}>
      <summary className="cursor-pointer">
        <span className="font-extrabold break-words">{sessionTitle(workout)}</span>
        <span className="block text-sm text-muted">{formatDate(workout.started_at)} · {countOf(sets, 'set')} · {formatDuration(sessionDurationMs(workout) ?? 0)}</span>
      </summary>
      <ul className="m-0 mt-3 grid list-none grid-cols-1 gap-3 p-0">
        {workout.exercises.map((exercise, i) => {
          const category: Category = exercise.category in CATEGORY_INFO ? (exercise.category as Category) : 'strength'
          return (
            <li key={i} className="flex gap-3" style={{ '--tint': CATEGORY_INFO[category].color } as CSSProperties}>
              <CategoryTile category={category} size={2.25} />
              <div className="min-w-0">
                <p className="font-bold break-words">{exercise.name}</p>
                <p className="text-sm text-muted">{exercise.sets.map((set) => formatEntry({ ...set, rpe: null }, profile.weight_unit, lengthUnitFor(category, profile.distance_unit))).join(' · ')}</p>
              </div>
            </li>
          )
        })}
      </ul>
    </details>
  )
}
