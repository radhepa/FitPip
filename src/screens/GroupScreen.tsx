import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { AccountButtons } from '../components/buddies/AccountButtons'
import { ActiveGroup } from '../components/buddies/ActiveGroup'
import { CommitmentStep } from '../components/buddies/CommitmentStep'
import { GroupMenu } from '../components/buddies/GroupMenu'
import { Lobby } from '../components/buddies/Lobby'
import { StaleNotice } from '../components/buddies/StaleNotice'
import { EmptyState, ErrorBanner, Loading } from '../components/feedback'
import { MoreIcon } from '../components/icons'
import { PageHeader } from '../components/PageHeader'
import { getGroup } from '../data/groups'
import { useAuth } from '../hooks/useAuth'
import { isRefusal, useServerData } from '../hooks/useServerData'
import { groupSummary } from '../lib/groups'

const POLL_MS = 3000

/** One group: its lobby while people join, then my commitment, then how everyone is doing. */
export function GroupScreen() {
  const { session } = useAuth()
  if (!session?.guest) return <Loaded />
  return (
    <>
      <PageHeader back backTo="/buddies" title="Gym buddies" />
      <p className="mb-4 text-muted">Groups need an account.</p>
      <AccountButtons />
    </>
  )
}

function Loaded() {
  const { id = '' } = useParams()
  const [forming, setForming] = useState(false)
  const { data: group, error, reload } = useServerData(
    `group:${id}`,
    async () => {
      const loaded = await getGroup(id)
      setForming(loaded.status === 'forming')
      return loaded
    },
    // Only the lobby is live: people's circles appear as they join.
    forming ? POLL_MS : 0,
  )
  const [menu, setMenu] = useState<'menu' | 'leave' | null>(null)

  if (isRefusal(error)) {
    return (
      <>
        <PageHeader back backTo="/buddies" title="Group" />
        <EmptyState title="This group isn’t here any more">It may have been deleted, or you’re no longer in it.</EmptyState>
      </>
    )
  }
  const me = group?.members.find((m) => m.is_me)
  if (!group || !me) {
    return (
      <>
        <PageHeader back backTo="/buddies" title="Group" />
        {error ? <ErrorBanner error={error} onRetry={reload} /> : <Loading />}
      </>
    )
  }

  return (
    <>
      <PageHeader
        back
        backTo="/buddies"
        title={group.name}
        subtitle={groupSummary(group)}
        action={<button type="button" className="icon-button" aria-label="Group options" onClick={() => setMenu('menu')}><MoreIcon /></button>}
      />
      <StaleNotice error={error} onRetry={reload} />
      {group.status === 'forming' ? (
        <Lobby group={group} me={me} onChanged={reload} />
      ) : !me.ready ? (
        <CommitmentStep group={group} onSaved={reload} onLeave={() => setMenu('leave')} />
      ) : (
        <ActiveGroup group={group} me={me} onChanged={reload} />
      )}
      {menu && <GroupMenu start={menu} group={group} me={me} onChanged={reload} onClose={() => setMenu(null)} />}
    </>
  )
}
