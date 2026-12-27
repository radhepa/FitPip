import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { groupSummary, memberStatus, myTodos, STATUS_LABEL } from '../../lib/groups'
import type { Group } from '../../types/groups'
import { ChevronIcon } from '../icons'
import { BuddyCircle, BuddyTile } from './BuddyCircle'

const COMPACT = 6

/** One group: how everyone is doing and what it needs from me. Compact on Today, with names on the Buddies tab. */
export function GroupCard({ group, compact = false, index = 0 }: { group: Group; compact?: boolean; index?: number }) {
  const todos = myTodos(group)
  const hidden = compact ? group.members.length - COMPACT : 0
  return (
    <Link to={`/buddies/${group.id}`} className="card pressable block p-4" style={{ '--i': index } as CSSProperties}>
      <span className="flex items-center gap-2">
        <span className="min-w-0 flex-1">
          <span className="block truncate font-extrabold">{group.name}</span>
          <span className="block text-sm text-muted">{groupSummary(group)}</span>
        </span>
        <ChevronIcon size="size-5" />
      </span>
      {compact ? (
        <span className="mt-3 flex items-center gap-2.5">
          {group.members.slice(0, COMPACT).map((m) => <BuddyCircle key={m.user_id} member={m} status={memberStatus(group, m)} size={38} />)}
          {hidden > 0 && <span className="text-sm font-bold text-muted">+{hidden}</span>}
        </span>
      ) : (
        <span className="buddy-grid mt-3">
          {group.members.map((m, i) => {
            const status = memberStatus(group, m)
            return <BuddyTile key={m.user_id} member={m} status={status} size={52} index={i} caption={group.status === 'active' ? STATUS_LABEL[status] : undefined} />
          })}
        </span>
      )}
      {todos.map((todo) => (
        <span key={todo} className="mt-3 flex items-start gap-2 text-sm font-bold text-accent">
          <span className="mt-1.5 size-2 shrink-0 rounded-full bg-accent" aria-hidden="true" />
          <span className="line-clamp-2 min-w-0 break-words">{todo}</span>
        </span>
      ))}
    </Link>
  )
}
