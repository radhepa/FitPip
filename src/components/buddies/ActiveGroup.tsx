import { useState } from 'react'
import { Link } from 'react-router-dom'
import { reviewReason, settlePunishment } from '../../data/groups'
import { useServerAction } from '../../hooks/useServerData'
import { dateMs } from '../../lib/bodyWeight'
import { formatDate } from '../../lib/format'
import { memberStatus, owedDays, reasonsToReview, STATUS_LABEL } from '../../lib/groups'
import { MAX_GROUP_MEMBERS, type Group, type GroupDay, type GroupMember } from '../../types/groups'
import { Button } from '../Button'
import { ChevronIcon } from '../icons'
import { Sheet } from '../Sheet'
import { BuddyCircle, BuddyTile, DayStrip } from './BuddyCircle'
import { Commitment } from './Commitment'
import { CommitmentForm } from './CommitmentForm'
import { InviteButtons } from './InviteButtons'
import { ReasonSheet } from './ReasonSheet'

const dayName = (day: GroupDay) => `${formatDate(dateMs(day.date))}${day.label ? ` · ${day.label}` : ''}`

/** The running group: what needs me, everyone today, who owes what, recent days and my commitment. */
export function ActiveGroup({ group, me, onChanged }: { group: Group; me: GroupMember; onChanged: () => void }) {
  const { busy, error, run } = useServerAction()
  const [reasonFor, setReasonFor] = useState<GroupDay | null>(null)
  const [editing, setEditing] = useState(false)

  const act = async (action: () => Promise<unknown>) => {
    await run(action)
    onChanged()
  }
  const myDebts = owedDays(me)
  const reviews = reasonsToReview(group)
  const today = me.days.at(-1)
  const theirDebts = group.members.filter((m) => !m.is_me).flatMap((member) => owedDays(member).map((day) => ({ member, day })))

  return (
    <div className="grid grid-cols-1 gap-7">
      {(myDebts.length > 0 || reviews.length > 0) && (
        <section>
          <div className="section-heading"><h2>Up to you</h2></div>
          <div className="grid grid-cols-1 gap-2.5">
            {myDebts.map((day) => (
              <div key={day.date} className="card p-4">
                <p className="text-sm text-muted">{day.status === 'owed' ? 'Your reason was turned down' : 'No workout logged'} · {dayName(day)}</p>
                <p className="mt-1 font-extrabold break-words">{me.punishment}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" variant="primary" className="flex-1" disabled={busy} onClick={() => act(() => settlePunishment(group.id, day.date))}>I did it</Button>
                  {day.status === 'missed' && <Button size="sm" className="flex-1" disabled={busy} onClick={() => setReasonFor(day)}>I had a reason</Button>}
                </div>
                {day.status === 'missed' && <p className="mt-2 text-xs text-muted">Trained that day? It clears itself once the phone you logged it on syncs.</p>}
              </div>
            ))}
            {reviews.map(({ member, day }) => (
              <div key={`${member.user_id}-${day.date}`} className="card p-4">
                <div className="flex items-start gap-3">
                  <BuddyCircle member={member} status="waiting" size={40} />
                  <div className="min-w-0">
                    <p className="text-sm text-muted"><strong className="text-text">{member.name}</strong> · {dayName(day)}</p>
                    <p className="mt-1 break-words">“{day.reason}”</p>
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" variant="primary" className="flex-1" disabled={busy} onClick={() => act(() => reviewReason(group.id, member.user_id, day.date, true))}>Fair enough</Button>
                  <Button size="sm" className="flex-1" disabled={busy} onClick={() => act(() => reviewReason(group.id, member.user_id, day.date, false))}>Not a reason</Button>
                </div>
              </div>
            ))}
            {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          </div>
        </section>
      )}

      <section className="card p-4">
        <h2 className="mb-3 font-display text-xl font-extrabold">Today</h2>
        <div className="buddy-grid">
          {group.members.map((m, i) => {
            const status = memberStatus(group, m)
            return <BuddyTile key={m.user_id} member={m} status={status} size={60} index={i} to={`/buddies/${group.id}/${m.user_id}`} caption={STATUS_LABEL[status]} />
          })}
        </div>
        {today?.status === 'planned' && (
          <button type="button" className="mt-3 min-h-11 w-full text-sm font-bold text-accent" onClick={() => setReasonFor(today)}>Can’t make it today? Give a reason</button>
        )}
        {today?.status === 'waiting' && <p className="mt-3 text-center text-sm text-muted">Your reason for today is waiting for someone to decide.</p>}
      </section>

      {theirDebts.length > 0 && (
        <section>
          <div className="section-heading"><h2>Who owes what</h2></div>
          <ul className="card m-0 list-none divide-y divide-line px-4 py-1">
            {theirDebts.map(({ member, day }) => (
              <li key={`${member.user_id}-${day.date}`} className="py-3">
                <p className="text-sm text-muted"><strong className="text-text">{member.name}</strong> · {dayName(day)}</p>
                <p className="font-bold break-words">{member.punishment}</p>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">A miss may just be a phone that hasn’t synced yet. It clears itself when it does.</p>
        </section>
      )}

      <section>
        <div className="section-heading"><h2>This past week</h2></div>
        <ul className="m-0 grid list-none grid-cols-1 gap-2.5 p-0">
          {group.members.map((m) => (
            <li key={m.user_id} className="card pressable p-3.5">
              {/* The link covers the card, so the days under it stay readable to a screen reader. */}
              <Link to={`/buddies/${group.id}/${m.user_id}`} className="flex items-center gap-2 after:absolute after:inset-0 after:rounded-[inherit]" aria-label={`${m.is_me ? 'You' : m.name}: schedule and workouts`}>
                <span className="min-w-0 flex-1 truncate font-extrabold">{m.is_me ? 'You' : m.name}</span>
                <ChevronIcon size="size-5" />
              </Link>
              {m.days.length > 0 ? <div className="mt-2"><DayStrip days={m.days.slice(-7)} /></div> : <p className="text-sm text-muted">{STATUS_LABEL[memberStatus(group, m)]}</p>}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <div className="section-heading">
          <h2>Your commitment</h2>
          <button type="button" className="text-link" onClick={() => setEditing(true)}>Change</button>
        </div>
        <Commitment member={me} />
      </section>

      {group.members.length < MAX_GROUP_MEMBERS && (
        <section>
          <div className="section-heading"><h2>Invite more people</h2></div>
          <InviteButtons group={group} />
        </section>
      )}

      {reasonFor && <ReasonSheet groupId={group.id} day={reasonFor} onClose={() => setReasonFor(null)} onSent={onChanged} />}
      <Sheet open={editing} title="Change your commitment" onClose={() => setEditing(false)}>
        <CommitmentForm
          groupId={group.id}
          schedule={me.schedule}
          kind={me.punishment_kind}
          punishment={me.punishment ?? ''}
          submitLabel="Save, starting tomorrow"
          onSaved={() => { setEditing(false); onChanged() }}
        />
      </Sheet>
    </div>
  )
}
