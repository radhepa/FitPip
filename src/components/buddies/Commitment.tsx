import { WEEK_ORDER, WEEKDAY_NAMES } from '../../lib/weekPlan'
import type { GroupMember, PunishmentKind } from '../../types/groups'

const KIND_LABEL: Record<PunishmentKind, string> = { dare: 'Dare', favor: 'Special favor', custom: 'Punishment' }

/** Someone's posted training days and what they owe for a miss. */
export function Commitment({ member }: { member: GroupMember }) {
  if (!member.ready) return <p className="card card-pad text-sm text-muted">No schedule posted yet.</p>
  return (
    <div className="card p-4">
      <ul className="m-0 grid list-none grid-cols-1 gap-1.5 p-0">
        {WEEK_ORDER.flatMap((weekday) => member.schedule.filter((d) => d.weekday === weekday)).map((d) => (
          <li key={d.weekday} className="flex gap-3 text-sm">
            <span className="w-24 shrink-0 font-bold">{WEEKDAY_NAMES[d.weekday]}</span>
            <span className="min-w-0 break-words text-muted">{d.label ?? 'Training'}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 border-t border-line pt-3 text-sm text-muted">{member.punishment_kind ? KIND_LABEL[member.punishment_kind] : 'Punishment'} for a miss</p>
      <p className="font-bold break-words">{member.punishment}</p>
    </div>
  )
}
