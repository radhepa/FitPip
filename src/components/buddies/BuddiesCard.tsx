import { useState } from 'react'
import { Link } from 'react-router-dom'
import { listMyGroups } from '../../data/groups'
import { useAuth } from '../../hooks/useAuth'
import { useServerData } from '../../hooks/useServerData'
import { myTodos } from '../../lib/groups'
import { UsersIcon } from '../icons'
import { GroupCard } from './GroupCard'

const DISMISSED = 'fitpip.buddies-card-dismissed'
const SHOWN = 2

/** Today's gym buddies card: an invitation to start a group, or how everyone is doing today. */
export function BuddiesCard() {
  const { session } = useAuth()
  return session && !session.guest ? <SignedInCard /> : null
}

/** Shows nothing while loading and when anything goes wrong: Today works without it. */
function SignedInCard() {
  const { data: groups, error } = useServerData('groups', listMyGroups)
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(DISMISSED) !== null
    } catch {
      return false
    }
  })
  if (error || !groups) return null

  if (groups.length === 0) {
    if (dismissed) return null
    return (
      <div className="card page-enter flex items-center gap-1 pr-1">
        <Link to="/buddies" className="pressable flex min-w-0 flex-1 items-center gap-3 py-3 pl-4">
          <span className="icon-tile"><UsersIcon /></span>
          <span className="min-w-0">
            <span className="block font-extrabold">Train with your friends</span>
            <span className="block text-sm text-muted">Start a group and keep each other going</span>
          </span>
        </Link>
        <button
          type="button"
          className="icon-button !border-transparent !bg-transparent !text-muted"
          aria-label="Hide this"
          onClick={() => {
            setDismissed(true)
            try {
              localStorage.setItem(DISMISSED, '1')
            } catch {
              // It comes back next time.
            }
          }}
        >
          ×
        </button>
      </div>
    )
  }

  const needsMe = (group: (typeof groups)[number]) => (myTodos(group).length > 0 ? 0 : 1)
  return (
    <div className="page-enter grid grid-cols-1 gap-3">
      {[...groups].sort((a, b) => needsMe(a) - needsMe(b)).slice(0, SHOWN).map((group) => <GroupCard key={group.id} group={group} compact />)}
      {groups.length > SHOWN && <Link to="/buddies" className="text-link justify-self-center">See all {groups.length} groups</Link>}
    </div>
  )
}
