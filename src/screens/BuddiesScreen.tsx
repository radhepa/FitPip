import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { AgreeToRules } from '../components/buddies/AgreeToRules'
import { AccountButtons } from '../components/buddies/AccountButtons'
import { BuddyCircle } from '../components/buddies/BuddyCircle'
import { GroupCard } from '../components/buddies/GroupCard'
import { StaleNotice } from '../components/buddies/StaleNotice'
import { Button } from '../components/Button'
import { ErrorBanner, Loading } from '../components/feedback'
import { PlusIcon } from '../components/icons'
import { PageHeader } from '../components/PageHeader'
import { Sheet } from '../components/Sheet'
import { createGroup, listBlocked, listMyGroups, unblockMember } from '../data/groups'
import { MAX_DISPLAY_NAME } from '../data/settings'
import { useAuth } from '../hooks/useAuth'
import { useServerAction, useServerData } from '../hooks/useServerData'
import { useSettings } from '../hooks/useSettings'
import { inviteCodeFrom, LIMITS, type CircleStatus } from '../lib/groups'

export function BuddiesScreen() {
  const { session } = useAuth()
  if (!session?.guest) return <MyGroups />
  return (
    <>
      <PageHeader title="Gym buddies" />
      <HowItWorks />
      <p className="my-4 text-sm text-muted">Groups need an account, so your buddies can see your workouts. Workouts you logged as a guest stay on this device.</p>
      <AccountButtons />
    </>
  )
}

function MyGroups() {
  const { data: groups, error, loading, reload } = useServerData('groups', listMyGroups)
  const [sheet, setSheet] = useState<'create' | 'code' | 'blocked' | null>(null)
  const actions = (
    <div className="mt-4 grid grid-cols-1 gap-2">
      <Button variant="primary" onClick={() => setSheet('create')}><PlusIcon /> Make a group</Button>
      <Button onClick={() => setSheet('code')}>Have an invite code?</Button>
      <Button variant="ghost" onClick={() => setSheet('blocked')}>Blocked people</Button>
    </div>
  )
  return (
    <>
      <PageHeader title="Gym buddies" subtitle={groups && groups.length > 0 ? 'Show up for each other.' : undefined} />
      {loading && <Loading rows={2} />}
      {groups ? <StaleNotice error={error} onRetry={reload} /> : <ErrorBanner error={error} onRetry={reload} />}
      {groups?.length === 0 && <HowItWorks />}
      {groups && groups.length > 0 && (
        <div className="stagger grid grid-cols-1 gap-3">
          {groups.map((group, i) => <GroupCard key={group.id} group={group} index={i} />)}
        </div>
      )}
      {groups && actions}
      <Sheet open={sheet === 'create'} title="Make a group" onClose={() => setSheet(null)}><CreateForm /></Sheet>
      <Sheet open={sheet === 'code'} title="Join with a code" onClose={() => setSheet(null)}><CodeForm /></Sheet>
      <Sheet open={sheet === 'blocked'} title="Blocked people" onClose={() => setSheet(null)}><BlockedPeople onChanged={reload} /></Sheet>
    </>
  )
}

const EXAMPLE: { name: string; id: string; status: CircleStatus }[] = [
  { name: 'Alex Kim', id: 'a', status: 'done' },
  { name: 'Jordan Bell', id: 'd', status: 'done' },
  { name: 'Riley Cruz', id: 'b', status: 'planned' },
  { name: 'Morgan Tate', id: 'g', status: 'rest' },
]

const STEPS = [
  ['Send one link', 'to a few friends or the group chat. Two to ten people.'],
  ['Everyone posts their week', 'and picks their own punishment: a dare, a favor, anything harmless.'],
  ['Miss a day without a good reason?', 'Then you owe it.'],
] as const

/** The whole idea in one glance. */
function HowItWorks() {
  return (
    <section className="card card-hero p-4 min-[360px]:p-5">
      <div className="mb-4 flex justify-center gap-2 min-[360px]:gap-4" aria-hidden="true">
        {EXAMPLE.map((m) => <BuddyCircle key={m.id} member={{ user_id: m.id, name: m.name, is_me: false, avatar: null }} status={m.status} size={56} />)}
      </div>
      <h2 className="text-center font-display text-[clamp(1.3rem,6vw,1.5rem)] leading-tight font-extrabold text-balance">It’s harder to skip when your friends can see</h2>
      <ol className="m-0 mt-4 grid list-none grid-cols-1 gap-3 p-0">
        {STEPS.map(([title, text], i) => (
          <li key={title} className="flex gap-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent/20 text-sm font-extrabold text-accent" aria-hidden="true">{i + 1}</span>
            <span className="min-w-0 text-sm"><strong>{title}</strong> <span className="text-muted">{text}</span></span>
          </li>
        ))}
      </ol>
    </section>
  )
}

function CreateForm() {
  const navigate = useNavigate()
  const { displayName, setDisplayName } = useSettings()
  const [name, setName] = useState('')
  const [myName, setMyName] = useState(displayName ?? '')
  const { busy, error, run } = useServerAction()

  async function submit(e: FormEvent) {
    e.preventDefault()
    const again = error !== null
    await run(async (live) => {
      // The attempt that seemed to fail may have reached the server after all.
      const made = again && (await listMyGroups()).find((g) => g.status === 'forming' && g.name === name.trim() && g.members.length === 1)
      const id = made ? made.id : await createGroup(name.trim(), myName.trim())
      if (!live()) return
      if (myName.trim() !== displayName) await setDisplayName(myName).catch(() => {})
      navigate(`/buddies/${id}`)
    })
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-4">
      <label className="block">
        <span className="section-label">Group name</span>
        <input className="field" required maxLength={LIMITS.groupName} value={name} placeholder="6am crew" onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="block">
        <span className="section-label">Your name (also on your profile)</span>
        <input className="field" required maxLength={MAX_DISPLAY_NAME} autoComplete="nickname" value={myName} onChange={(e) => setMyName(e.target.value)} />
      </label>
      <p className="text-sm text-muted">People who join can see your schedule, workouts and best lifts, and you can see theirs.</p>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <Button type="submit" variant="primary" block disabled={busy || !name.trim() || !myName.trim()}>{busy ? 'Making it…' : 'Make group'}</Button>
      <AgreeToRules action="making a group" />
    </form>
  )
}

function BlockedPeople({ onChanged }: { onChanged: () => void }) {
  const { data: people, error, loading, reload } = useServerData('blocked', listBlocked)
  const { busy, error: failed, run } = useServerAction()
  if (!people) return loading ? <Loading rows={1} /> : <ErrorBanner error={error} onRetry={reload} />
  if (people.length === 0) return <p className="text-muted">Nobody. You can block someone from a group’s options (the three dots).</p>
  return (
    <>
      <p className="mb-3 text-sm text-muted">You and these people don’t see each other in any group.</p>
      <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0">
        {people.map((person) => (
          <li key={person.user_id} className="flex items-center justify-between gap-3">
            <span className="min-w-0 font-bold break-words">{person.name}</span>
            <Button
              size="sm"
              disabled={busy}
              aria-label={`Unblock ${person.name}`}
              onClick={async () => {
                if (!(await run(() => unblockMember(person.user_id)))) return
                reload()
                onChanged()
              }}
            >
              Unblock
            </Button>
          </li>
        ))}
      </ul>
      {failed && <p role="alert" className="mt-3 text-sm text-danger">{failed}</p>}
    </>
  )
}

function CodeForm() {
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const [wrong, setWrong] = useState(false)

  function submit(e: FormEvent) {
    e.preventDefault()
    const code = inviteCodeFrom(text)
    if (code) navigate(`/join/${code}`)
    else setWrong(true)
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-4">
      <label className="block">
        <span className="section-label">Paste the invite link or code</span>
        <input
          className="field"
          required
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          value={text}
          aria-invalid={wrong}
          onChange={(e) => { setText(e.target.value); setWrong(false) }}
        />
      </label>
      {wrong && <p role="alert" className="text-sm text-danger">That doesn’t look like an invite. Copy the whole link from the message and paste it here.</p>}
      <Button type="submit" variant="primary" block disabled={!text.trim()}>See the invite</Button>
    </form>
  )
}
