import type { CSSProperties } from 'react'
import { startGroup } from '../../data/groups'
import { useServerAction } from '../../hooks/useServerData'
import { MAX_GROUP_MEMBERS, type Group, type GroupMember } from '../../types/groups'
import { Button } from '../Button'
import { confetti } from '../fx'
import { BuddyTile } from './BuddyCircle'
import { InviteButtons } from './InviteButtons'

/** While the invite is out: circles pop in as people join, then the owner starts the group. */
export function Lobby({ group, me, onChanged }: { group: Group; me: GroupMember; onChanged: () => void }) {
  const { busy, error, run } = useServerAction()
  const count = group.members.length
  const owner = group.members.find((m) => m.is_owner)

  async function start() {
    if (await run(() => startGroup(group.id))) confetti()
    onChanged()
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <section className="card card-hero p-4">
        <div className="grid grid-cols-5 gap-x-1 gap-y-4">
          {group.members.map((m, i) => <BuddyTile key={m.user_id} member={m} status="joined" size={48} index={i} />)}
          {Array.from({ length: Math.max(0, MAX_GROUP_MEMBERS - count) }, (_, i) => (
            <span key={`empty-${i}`} className="buddy-tile" aria-hidden="true"><span className="buddy-empty" style={{ '--size': '48px' } as CSSProperties} /></span>
          ))}
        </div>
        <p role="status" className="mt-4 text-center text-sm font-bold">
          {count === 1 ? 'Just you so far. Send the link and watch them arrive.' : `${count} of up to ${MAX_GROUP_MEMBERS} are in`}
        </p>
      </section>

      {count < MAX_GROUP_MEMBERS && <InviteButtons group={group} primary={count < 2} />}

      {me.is_owner ? (
        <div>
          <Button variant={count < 2 ? 'secondary' : 'primary'} block disabled={busy || count < 2} onClick={start}>
            {busy ? 'Creating…' : 'Create accountability group'}
          </Button>
          <p className="mt-2 text-center text-sm text-muted">
            {count < 2 ? 'You need at least one more person first.' : 'Next, everyone posts their schedule. You can still add people later.'}
          </p>
          {error && <p role="alert" className="mt-1 text-center text-sm text-danger">{error}</p>}
        </div>
      ) : (
        <p className="card card-pad text-center text-sm">
          <span className="block font-bold">You’re in.</span>
          <span className="text-muted">Waiting for {owner?.name ?? 'the owner'} to create the group. You can close this and come back.</span>
        </p>
      )}
    </div>
  )
}
