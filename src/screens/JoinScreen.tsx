import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AccountButtons } from '../components/buddies/AccountButtons'
import { AgreeToRules } from '../components/buddies/AgreeToRules'
import { Button } from '../components/Button'
import { ErrorBanner, Loading } from '../components/feedback'
import { CheckIcon, MinusIcon } from '../components/icons'
import { joinGroup, previewInvite } from '../data/groups'
import { hasFinishedOnboarding } from '../data/onboarding'
import { MAX_DISPLAY_NAME } from '../data/settings'
import { useAsync } from '../hooks/useAsync'
import { useAuth } from '../hooks/useAuth'
import { isRefusal, useServerAction, useServerData } from '../hooks/useServerData'
import { useSettings } from '../hooks/useSettings'
import { useSyncStatus } from '../hooks/useSyncStatus'
import { countOf } from '../lib/format'
import { isInviteCode } from '../lib/groups'
import { clearPendingInvite, markInviteShown, savePendingInvite } from '../lib/pendingInvite'

/** Where an invite link lands. Works for anyone: signed out, a guest, brand new, or already in the group. */
export function JoinScreen() {
  const { code = '' } = useParams()
  const { session, loading } = useAuth()
  const sync = useSyncStatus()
  return (
    <main className="mx-auto min-h-dvh w-full max-w-md px-4 pt-[max(2rem,calc(env(safe-area-inset-top)+1rem))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      {!isInviteCode(code) ? (
        <Dead title="This invite link doesn’t work" text="Part of it may be missing. Open the link from the message again, or ask for a new one." />
      ) : loading ? (
        <Loading />
      ) : !session || session.guest ? (
        <SignedOut code={code} guest={Boolean(session)} />
      ) : !sync.initialSyncDone ? (
        <SetUpFirst code={code} />
      ) : (
        <SignedIn key={session.user.id} code={code} />
      )}
    </main>
  )
}

function SignedOut({ code, guest }: { code: string; guest: boolean }) {
  return (
    <>
      <Heading eyebrow="You’re invited" title="Join your friends’ gym buddies group" />
      <p className="mb-4 text-muted">See each other’s workouts, and settle up when someone misses a day. You need an account so the group knows it’s you.</p>
      <AccountButtons onLeave={() => savePendingInvite(code)} />
      <p className="mt-3 mb-6 text-center text-sm text-muted">{guest ? 'Workouts you logged as a guest stay on this device.' : 'We’ll bring you back to this invite.'}</p>
      <WhatTheySee />
      <Link to="/" onClick={clearPendingInvite} className="mt-4 block min-h-11 py-3 text-center text-sm font-semibold text-muted underline underline-offset-4">Not now</Link>
    </>
  )
}

/** A new account still has its first sync and welcome steps to go. They live in the app, which returns here after. */
function SetUpFirst({ code }: { code: string }) {
  const navigate = useNavigate()
  useEffect(() => {
    savePendingInvite(code)
    navigate('/', { replace: true })
  }, [code, navigate])
  return <Loading />
}

function SignedIn({ code }: { code: string }) {
  const onboarded = useAsync(hasFinishedOnboarding, [])
  if (onboarded.loading) return <Loading />
  return onboarded.data ? <Invite code={code} /> : <SetUpFirst code={code} />
}

function Invite({ code }: { code: string }) {
  const navigate = useNavigate()
  const { displayName, setDisplayName } = useSettings()
  const { data: invite, error, reload } = useServerData(`invite:${code}`, () => previewInvite(code))
  const { busy, error: joinError, run } = useServerAction()
  const [typed, setTyped] = useState<string | null>(null)
  const name = typed ?? displayName ?? ''
  const refused = isRefusal(error)
  const over = refused || invite?.already_member || invite?.full

  useEffect(markInviteShown, [])
  useEffect(() => {
    if (over) clearPendingInvite()
  }, [over])

  if (refused) return <Dead title="This invite no longer works" text="The group may have a new link. Ask whoever sent it for the latest one." />
  if (!invite) return error ? <><Heading title="Your invite" /><ErrorBanner error={error} onRetry={reload} /><NotNow /></> : <Loading />
  if (invite.already_member) {
    return (
      <>
        <Heading eyebrow="You’re already in" title={invite.group_name} />
        <Link to={`/buddies/${invite.group_id}`} replace className="app-button button-primary w-full">Open the group</Link>
      </>
    )
  }
  if (invite.full) return <Dead title={`${invite.group_name} is full`} text={`It has ${invite.member_count} people, the most a group can have. Ask ${invite.invited_by} to make room, then open the link again.`} />

  async function join(e: FormEvent) {
    e.preventDefault()
    await run(async (live) => {
      const id = await joinGroup(code, name.trim())
      if (!live()) return
      clearPendingInvite()
      // The group shows the profile name once there is one, so a name changed here is changed there too.
      if (name.trim() !== displayName) await setDisplayName(name).catch(() => {})
      navigate(`/buddies/${id}`, { replace: true })
    })
  }

  return (
    <form onSubmit={join}>
      <Heading eyebrow={`${invite.invited_by} invited you`} title={invite.group_name} />
      <p className="mb-5 text-muted">{countOf(invite.member_count, 'person is', 'people are')} in. You’ll see each other’s workouts, and whoever misses a day without a good reason owes a punishment they picked themselves.</p>
      <WhatTheySee />
      <label className="mt-5 mb-4 block">
        <span className="section-label">Your name (also on your profile)</span>
        <input className="field" required maxLength={MAX_DISPLAY_NAME} autoComplete="nickname" value={name} onChange={(e) => setTyped(e.target.value)} />
      </label>
      {joinError && <p role="alert" className="mb-3 text-sm text-danger">{joinError}</p>}
      <Button type="submit" variant="primary" block disabled={busy || !name.trim()}>{busy ? 'Joining…' : 'Join'}</Button>
      <AgreeToRules action="joining" />
      <NotNow />
    </form>
  )
}

function Heading({ eyebrow, title }: { eyebrow?: string; title: string }) {
  return (
    <header className="page-header">
      <div className="min-w-0">
        {eyebrow && <span className="page-eyebrow break-words">{eyebrow}</span>}
        <h1 className="break-words">{title}</h1>
      </div>
    </header>
  )
}

/** Says no to the invite, so it doesn't come back the next time the app opens. */
const NotNow = () => (
  <Link to="/" replace onClick={clearPendingInvite} className="mt-2 block min-h-11 py-3 text-center text-sm font-semibold text-muted underline underline-offset-4">Not now</Link>
)

function Dead({ title, text }: { title: string; text: string }) {
  return (
    <>
      <Heading title={title} />
      <p className="mb-5 text-muted">{text}</p>
      <Link to="/" replace onClick={clearPendingInvite} className="app-button button-secondary w-full">Go to FitPip</Link>
    </>
  )
}

/** Exactly what docs/gym-buddies.md says is shared. */
const SHARED = [
  'Your name and your avatar',
  'Your training schedule and your punishment',
  'Reasons you give for a missed day',
  'Finished workouts: name, time, exercises and sets in your units, including ones from before you joined',
  'Your best lifts',
]

function WhatTheySee() {
  const row = (text: ReactNode, icon: ReactNode, tone: string) => (
    <li key={String(text)} className="flex gap-2.5"><span className={`mt-0.5 shrink-0 ${tone}`} aria-hidden="true">{icon}</span><span className="min-w-0">{text}</span></li>
  )
  return (
    <section className="card p-4 text-sm">
      <h2 className="mb-2 font-extrabold">Everyone in the group will see</h2>
      <ul className="m-0 grid list-none grid-cols-1 gap-1.5 p-0">{SHARED.map((text) => row(text, <CheckIcon size="size-4" />, 'text-accent'))}</ul>
      <h2 className="mt-4 mb-2 font-extrabold">They never see</h2>
      <ul className="m-0 list-none p-0">{row('Your email, body weight, notes, calories or other settings', <MinusIcon size="size-4" />, 'text-muted')}</ul>
      <p className="mt-3 text-muted">You can leave at any time.</p>
    </section>
  )
}
