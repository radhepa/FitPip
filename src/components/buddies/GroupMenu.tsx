import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { blockMember, leaveGroup, removeMember, renameGroup, reportMember, resetInvite } from '../../data/groups'
import { forgetServerData } from '../../data/serverCache'
import { useServerAction } from '../../hooks/useServerData'
import { LIMITS } from '../../lib/groups'
import type { Group, GroupMember } from '../../types/groups'
import { Button } from '../Button'
import { Sheet } from '../Sheet'

type View = 'menu' | 'rename' | 'link' | 'remove' | 'report' | 'block' | 'leave'

const TITLE: Record<View, string> = { menu: 'Group options', rename: 'Rename group', link: 'New invite link', remove: 'Remove someone', report: 'Report someone', block: 'Block someone', leave: 'Leave group' }

/** Everything you can do to a group, each confirmed in the same sheet. */
export function GroupMenu({ start, group, me, onChanged, onClose }: { start: 'menu' | 'leave'; group: Group; me: GroupMember; onChanged: () => void; onClose: () => void }) {
  const navigate = useNavigate()
  const { busy, error, run } = useServerAction()
  const [view, setView] = useState<View>(start)
  const [name, setName] = useState(group.name)
  const [who, setWho] = useState<GroupMember | null>(null)
  const [reason, setReason] = useState('')
  const [reported, setReported] = useState(false)
  const others = group.members.filter((m) => !m.is_me)

  async function finish(action: () => Promise<unknown>) {
    if (await run(action)) {
      onClose()
      onChanged()
    }
  }

  const items: { view: View; show: boolean; danger?: boolean }[] = [
    { view: 'rename', show: me.is_owner },
    { view: 'link', show: me.is_owner },
    { view: 'remove', show: me.is_owner && others.length > 0 },
    { view: 'report', show: others.length > 0 },
    { view: 'block', show: others.length > 0 },
    { view: 'leave', show: true, danger: true },
  ]
  const picker = (
    <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Who?">
      {others.map((m) => (
        <button key={m.user_id} type="button" className="filter-chip !min-h-11 max-w-full" aria-pressed={who?.user_id === m.user_id} onClick={() => setWho(m)}>
          <span className="truncate">{m.name}</span>
        </button>
      ))}
    </div>
  )

  return (
    <Sheet open title={TITLE[view]} onClose={onClose}>
      {view === 'menu' && (
        <div className="grid grid-cols-1 gap-2">
          {items.filter((i) => i.show).map((i) => <Button key={i.view} variant={i.danger ? 'danger' : 'secondary'} block onClick={() => setView(i.view)}>{TITLE[i.view]}</Button>)}
        </div>
      )}
      {view === 'rename' && (
        <>
          <label className="mb-4 block">
            <span className="section-label">Group name</span>
            <input className="field" maxLength={LIMITS.groupName} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <Button variant="primary" block disabled={busy || !name.trim()} onClick={() => finish(() => renameGroup(group.id, name.trim()))}>Save</Button>
        </>
      )}
      {view === 'link' && (
        <>
          <p className="mb-4">The old link stops working, so anyone who hasn’t joined yet needs the new one. Nobody is removed.</p>
          <Button variant="primary" block disabled={busy} onClick={() => finish(() => resetInvite(group.id))}>Make a new link</Button>
        </>
      )}
      {view === 'remove' && (
        <>
          {picker}
          <p className="mb-4">Their schedule, reasons and punishments leave the group with them. The current invite link stops working too, so share the new one with anyone still joining.</p>
          <Button variant="danger" block disabled={busy || !who} onClick={() => who && finish(() => removeMember(group.id, who.user_id))}>{who ? `Remove ${who.name}` : 'Choose someone'}</Button>
        </>
      )}
      {view === 'report' && (reported ? (
        <>
          <p className="mb-4" role="status">Thanks. Your report was sent to the FitPip team, not to the group. Don’t want to see them, or be seen by them? Block them too.</p>
          <div className="grid grid-cols-1 gap-2">
            <Button variant="danger" block onClick={() => setView('block')}>Block {who?.name}</Button>
            <Button block onClick={onClose}>Done</Button>
          </div>
        </>
      ) : (
        <>
          {picker}
          <label className="mb-4 block">
            <span className="section-label">What’s wrong?</span>
            <textarea className="note-field" rows={3} maxLength={LIMITS.reason} value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
          <p className="mb-4 text-sm text-muted">Only the FitPip team sees this. The group isn’t told. See the <Link to="/rules" className="font-semibold text-accent underline">community rules</Link>.</p>
          <Button variant="danger" block disabled={busy || !who || !reason.trim()} onClick={async () => who && setReported(await run(() => reportMember(group.id, who.user_id, reason.trim())))}>
            {who ? `Report ${who.name}` : 'Choose someone'}
          </Button>
        </>
      ))}
      {view === 'block' && (
        <>
          {picker}
          <p className="mb-4">You won’t see each other in any group any more, including your workouts.{me.is_owner ? ' They’re also removed from groups you run, and the invite link changes.' : ''} They aren’t told. You can undo this under Blocked people on the Buddies tab.</p>
          <Button
            variant="danger"
            block
            disabled={busy || !who}
            onClick={() => who && finish(async () => {
              await blockMember(group.id, who.user_id)
              forgetServerData()
            })}
          >
            {who ? `Block ${who.name}` : 'Choose someone'}
          </Button>
        </>
      )}
      {view === 'leave' && (
        <>
          <p className="mb-4">
            Your schedule, reasons and punishments are removed, and the group can no longer see your workouts.
            {others.length === 0 ? ' You’re the only one here, so the group is deleted.' : me.is_owner ? ' The person who has been here longest takes over.' : ''}
          </p>
          <Button
            variant="danger"
            block
            disabled={busy}
            onClick={async () => {
              if (!(await run(() => leaveGroup(group.id)))) return
              forgetServerData()
              navigate('/buddies', { replace: true })
            }}
          >
            Leave {group.name}
          </Button>
        </>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
    </Sheet>
  )
}
