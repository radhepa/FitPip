import { listExercises } from '../../data/exercises'
import { listTemplates } from '../../data/templates'
import { listWeekPlan } from '../../data/weekPlan'
import { useAsync } from '../../hooks/useAsync'
import { memberStatus, scheduleFromPlan, STATUS_LABEL } from '../../lib/groups'
import type { Group, ScheduleDay } from '../../types/groups'
import { Loading } from '../feedback'
import { BuddyTile } from './BuddyCircle'
import { CommitmentForm } from './CommitmentForm'

const fromMyPlan = async (): Promise<ScheduleDay[]> => {
  const [items, routines, exercises] = await Promise.all([listWeekPlan(), listTemplates(), listExercises()])
  return scheduleFromPlan(items, { routines, exercises })
}

/** The group has started and I haven't committed yet: nothing else here until I do, or leave. */
export function CommitmentStep({ group, onSaved, onLeave }: { group: Group; onSaved: () => void; onLeave: () => void }) {
  const plan = useAsync(fromMyPlan, [])
  return (
    <div className="grid grid-cols-1 gap-5">
      <section className="card card-hero p-4">
        <h2 className="font-display text-2xl leading-tight font-extrabold">Your turn to commit</h2>
        <p className="mt-1 text-sm text-muted">Everyone posts a schedule and picks their own punishment before the group opens up.</p>
        <div className="buddy-grid mt-4">
          {group.members.map((m, i) => <BuddyTile key={m.user_id} member={m} status={memberStatus(group, m)} size={44} index={i} caption={m.ready ? 'Ready' : STATUS_LABEL.setup} />)}
        </div>
      </section>
      {plan.loading ? (
        <Loading />
      ) : (
        <section className="card p-4">
          {plan.data && plan.data.length > 0 && <p className="mb-3 text-sm text-muted">Filled in from your week plan. Change anything you like.</p>}
          <CommitmentForm groupId={group.id} schedule={plan.data ?? []} kind={null} punishment="" submitLabel="I’m in" onSaved={onSaved} />
        </section>
      )}
      <button type="button" className="min-h-11 text-sm font-semibold text-muted underline underline-offset-4" onClick={onLeave}>Not for me? Leave the group</button>
    </div>
  )
}
